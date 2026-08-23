import mongoose from 'mongoose';
import { AgentPipeline } from '../src/services/agent';
import { PolicyEngine } from '../src/services/policy';
import { Transaction } from '../src/models/Transaction';
import { CustomerHistory } from '../src/models/CustomerHistory';
import { RecoveryCase } from '../src/models/RecoveryCase';
import * as dotenv from 'dotenv';

dotenv.config();
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/recoveryos';

async function runTest() {
  console.log(`Connecting to MongoDB at ${MONGO_URI}...`);
  await mongoose.connect(MONGO_URI);

  // Fetch a random transaction (amount >= 500) and its customer to test the pipeline
  const transaction = await Transaction.findOne({ status: 'failed', amount: { $gte: 500 } });
  if (!transaction) {
    console.error('No failed transactions found. Did you run generate_synthetic_data?');
    process.exit(1);
  }

  const customer = await CustomerHistory.findOne({ customerId: transaction.customerId });
  if (!customer) {
    console.error(`Customer ${transaction.customerId} not found.`);
    process.exit(1);
  }

  console.log(`\n--- Starting Pipeline for Transaction ${transaction.transactionId} ---`);

  // Create a RecoveryCase
  const recoveryCase = new RecoveryCase({
    caseId: `case_${Math.random().toString(36).substr(2, 9)}`,
    transactionId: transaction.transactionId,
    status: 'open',
    currentStep: 'started'
  });
  await recoveryCase.save();

  // Step 0: Check stop conditions early
  const stopCheck = PolicyEngine.checkStopCondition(transaction, customer);
  if (stopCheck.shouldStop) {
    console.log(`[STOP] Pipeline halted early: ${stopCheck.reason}`);
    recoveryCase.status = 'stopped';
    await recoveryCase.save();
    await AgentPipeline.log_decision(recoveryCase.caseId, 'stop_check', { transactionId: transaction.transactionId }, stopCheck, 'Early stop condition met');
    process.exit(0);
  }

  // Step 1: Analyze Failure
  recoveryCase.currentStep = 'analyze_failure';
  await recoveryCase.save();
  const analysis = await AgentPipeline.analyze_failure(transaction);
  await AgentPipeline.log_decision(recoveryCase.caseId, 'analyze_failure', transaction, analysis, 'Analyzed transaction failure reason');
  console.log('[1] Analysis Result:', analysis);

  // Step 2: Calculate Score
  recoveryCase.currentStep = 'calculate_score';
  await recoveryCase.save();
  const { score, expectedValue } = AgentPipeline.calculate_recovery_score(transaction, customer);
  await AgentPipeline.log_decision(recoveryCase.caseId, 'calculate_score', { transactionId: transaction.transactionId, customerId: customer.customerId }, { score, expectedValue }, 'Calculated recovery probability and expected value');
  console.log(`[2] Recovery Score: ${score.toFixed(2)}, Expected Value: ₹${expectedValue.toFixed(2)}`);

  // Step 3: Choose Intervention
  recoveryCase.currentStep = 'choose_intervention';
  await recoveryCase.save();
  const intervention = await AgentPipeline.choose_intervention(transaction, score, customer);
  await AgentPipeline.log_decision(recoveryCase.caseId, 'choose_intervention', { score, expectedValue }, intervention, intervention.justification || 'No justification provided');
  console.log(`[3] Chosen Intervention: ${intervention.action} (Reason: ${intervention.justification})`);

  // Step 4: Execute Action
  recoveryCase.currentStep = 'execute_action';
  await recoveryCase.save();
  const executionResult = AgentPipeline.execute_recovery_action(intervention.action, transaction);
  await AgentPipeline.log_decision(recoveryCase.caseId, 'execute_action', { action: intervention.action }, executionResult, 'Executed the chosen action');
  console.log(`[4] Execution Result:`, executionResult);

  // Finish
  recoveryCase.status = executionResult.status === 'success' ? 'recovered' : 'open';
  await recoveryCase.save();
  console.log(`\n--- Pipeline Complete. Case Status: ${recoveryCase.status} ---`);

  mongoose.connection.close();
}

runTest().catch(console.error);
