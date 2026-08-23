import mongoose from 'mongoose';
import { AgentPipeline } from '../src/services/agent';
import { PolicyEngine } from '../src/services/policy';
import { Transaction } from '../src/models/Transaction';
import { CustomerHistory } from '../src/models/CustomerHistory';
import { RecoveryCase } from '../src/models/RecoveryCase';
import { RecoveryLog } from '../src/models/RecoveryLog';
import { SimulationRun } from '../src/models/SimulationRun';
import * as dotenv from 'dotenv';

dotenv.config();
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/recoveryos';

async function runSimulator() {
  console.log(`[SIMULATOR] Connecting to MongoDB at ${MONGO_URI}...`);
  await mongoose.connect(MONGO_URI);

  console.log('[SIMULATOR] Clearing previous cases and logs to keep the audit trail fresh...');
  await RecoveryCase.deleteMany({});
  await RecoveryLog.deleteMany({});
  
  const transactions = await Transaction.find({ status: 'failed' });
  if (transactions.length === 0) {
    console.error('[SIMULATOR] No failed transactions found. Please run generate_synthetic_data first.');
    process.exit(1);
  }

  console.log(`[SIMULATOR] Found ${transactions.length} failed transactions. Starting batch processing...`);
  
  let totalAtRiskValue = 0;
  let totalRecoveredValue = 0;
  let stoppedCases = 0;
  const actionsBreakdown: Record<string, number> = { retry: 0, message: 0, alt_method: 0 };
  
  const runId = `sim_run_${Date.now()}`;

  for (let i = 0; i < transactions.length; i++) {
    const transaction = transactions[i];
    totalAtRiskValue += transaction.amount;
    
    const customer = await CustomerHistory.findOne({ customerId: transaction.customerId });
    if (!customer) {
      console.warn(`[SIMULATOR] Skipping txn ${transaction.transactionId} - customer not found.`);
      continue;
    }

    const caseId = `case_${transaction.transactionId}_${Date.now()}`;
    const recoveryCase = new RecoveryCase({
      caseId,
      transactionId: transaction.transactionId,
      status: 'open',
      currentStep: 'started'
    });
    await recoveryCase.save();

    // 0. Stop Check
    const stopCheck = PolicyEngine.checkStopCondition(transaction, customer);
    if (stopCheck.shouldStop) {
      recoveryCase.status = 'stopped';
      await recoveryCase.save();
      await AgentPipeline.log_decision(caseId, 'stop_check', { transactionId: transaction.transactionId }, stopCheck, 'Early stop condition met');
      stoppedCases++;
      continue;
    }

    // 1. Analyze
    recoveryCase.currentStep = 'analyze_failure';
    await recoveryCase.save();
    const analysis = await AgentPipeline.analyze_failure(transaction);
    await AgentPipeline.log_decision(caseId, 'analyze_failure', transaction, analysis, 'Analyzed transaction failure reason');

    // 2. Score
    recoveryCase.currentStep = 'calculate_score';
    await recoveryCase.save();
    const { score, expectedValue } = AgentPipeline.calculate_recovery_score(transaction, customer);
    await AgentPipeline.log_decision(caseId, 'calculate_score', { transactionId: transaction.transactionId }, { score, expectedValue }, 'Calculated recovery score');

    // 3. Intervene
    recoveryCase.currentStep = 'choose_intervention';
    await recoveryCase.save();
    const intervention = await AgentPipeline.choose_intervention(transaction, score, customer);
    await AgentPipeline.log_decision(caseId, 'choose_intervention', { score, expectedValue }, intervention, intervention.justification || 'No justification provided');

    // 4. Execute
    recoveryCase.currentStep = 'execute_action';
    await recoveryCase.save();
    const executionResult = AgentPipeline.execute_recovery_action(intervention.action, transaction);
    await AgentPipeline.log_decision(caseId, 'execute_action', { action: intervention.action }, executionResult, 'Executed the chosen action');

    // Tally results
    if (executionResult.status === 'success') {
      recoveryCase.status = 'recovered';
      totalRecoveredValue += transaction.amount;
      if (actionsBreakdown[intervention.action] !== undefined) {
        actionsBreakdown[intervention.action]++;
      } else {
        actionsBreakdown[intervention.action] = 1;
      }
    } else {
      recoveryCase.status = 'open'; // failed to recover completely
    }
    
    await recoveryCase.save();
    
    // Progress logging
    if ((i + 1) % 10 === 0) {
      console.log(`[SIMULATOR] Processed ${i + 1}/${transactions.length} transactions...`);
    }
  }

  const recoveryRate = (totalRecoveredValue / totalAtRiskValue) * 100;

  console.log('\n=========================================');
  console.log('       SYNTHETIC DATA SIMULATION');
  console.log('=========================================');
  console.log(`Total Transactions Processed : ${transactions.length}`);
  console.log(`Total At-Risk Value          : ₹${totalAtRiskValue.toFixed(2)}`);
  console.log(`Total Recovered Value        : ₹${totalRecoveredValue.toFixed(2)}`);
  console.log(`Recovery Rate                : ${recoveryRate.toFixed(2)}%`);
  console.log(`Stopped Cases (Policy rules) : ${stoppedCases}`);
  console.log(`Actions Taken:`);
  console.log(`  - Retries                  : ${actionsBreakdown.retry || 0}`);
  console.log(`  - Messages                 : ${actionsBreakdown.message || 0}`);
  console.log(`  - Alternate Methods        : ${actionsBreakdown.alt_method || 0}`);
  console.log('=========================================\n');

  // Save the run to DB
  const simRun = new SimulationRun({
    runId,
    totalTransactionsProcessed: transactions.length,
    totalAtRiskValue,
    totalRecoveredValue,
    recoveryRate,
    actionsBreakdown,
    stoppedCases
  });
  await simRun.save();
  
  console.log(`[SIMULATOR] Saved SimulationRun ${runId} to database.`);

  mongoose.connection.close();
}

runSimulator().catch(console.error);
