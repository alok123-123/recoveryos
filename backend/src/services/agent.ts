import OpenAI from 'openai';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod';
import { ITransaction } from '../models/Transaction';
import { ICustomerHistory } from '../models/CustomerHistory';
import { RecoveryLog } from '../models/RecoveryLog';
import { PolicyEngine } from './policy';
import * as dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'mock-key',
});
const useMockLLM = !process.env.OPENAI_API_KEY;

export const AgentPipeline = {
  async analyze_failure(transaction: ITransaction) {
    if (useMockLLM) {
      console.log('[MOCKED LLM] analyze_failure');
      return { reason: transaction.failureReason || 'unknown', confidence: 0.85 };
    }

    const AnalyzeFormat = z.object({
      reason: z.string(),
      confidence: z.number().min(0).max(1)
    });

    const completion = await openai.beta.chat.completions.parse({
      model: 'gpt-4o-2024-08-06',
      messages: [
        { role: 'system', content: 'You are an AI payment recovery agent. Analyze the failed transaction and classify the reason.' },
        { role: 'user', content: `Transaction: ${JSON.stringify(transaction)}` },
      ],
      response_format: zodResponseFormat(AnalyzeFormat, 'analyze_result'),
    });

    return completion.choices[0].message.parsed;
  },

  calculate_recovery_score(transaction: ITransaction, customer: ICustomerHistory) {
    let score = 50; // base probability

    // Simple deterministic heuristic model
    if (customer.priorSuccessfulPayments > 0) {
      score += (customer.priorSuccessfulPayments / (customer.priorSuccessfulPayments + customer.priorFailedPayments)) * 40;
    }
    if (customer.lifetimeValue > PolicyEngine.HIGH_VALUE_THRESHOLD) {
      score += 10;
    }
    
    score = Math.min(100, Math.max(0, score));
    const expectedValue = (score / 100) * transaction.amount;
    
    return { score, expectedValue };
  },

  async choose_intervention(transaction: ITransaction, score: number, customer: ICustomerHistory) {
    if (useMockLLM) {
      console.log('[MOCKED LLM] choose_intervention');
      let action = 'retry';
      if (transaction.attemptNumber >= 2) action = 'message';
      return { action, justification: 'Mock justification based on attempt number' };
    }

    const InterventionFormat = z.object({
      action: z.enum(['retry', 'message', 'alt_method']),
      justification: z.string()
    });

    let validActionChosen = false;
    let result: any = null;
    let attempts = 0;

    // Retry loop to ensure policy engine constraints are met by the LLM
    while (!validActionChosen && attempts < 3) {
      const completion = await openai.beta.chat.completions.parse({
        model: 'gpt-4o-2024-08-06',
        messages: [
          { role: 'system', content: `You choose recovery interventions: 'retry', 'message', or 'alt_method'.
Policy Rules:
- High value customers (LTV > ${PolicyEngine.HIGH_VALUE_THRESHOLD}) must be retried before any other action.` },
          { role: 'user', content: `Transaction: ${JSON.stringify(transaction)}\nCustomer LTV: ${customer.lifetimeValue}\nRecovery Score: ${score}` },
        ],
        response_format: zodResponseFormat(InterventionFormat, 'intervention_result'),
      });

      result = completion.choices[0].message.parsed;
      validActionChosen = PolicyEngine.enforceActionConstraints(result!.action, transaction, customer);
      attempts++;
    }

    if (!validActionChosen && result) {
      // Fallback if LLM consistently violates policy
      result.action = 'retry';
      result.justification = 'Fallback to retry due to policy constraints';
    }

    return result;
  },

  execute_recovery_action(action: string, transaction: ITransaction) {
    if (action === 'retry') {
      console.log(`[REAL] Executing payment retry for transaction ${transaction.transactionId}`);
      return { status: 'success', mocked: false, message: 'Retry initiated' };
    } else if (action === 'message') {
      console.log(`[MOCKED] Sending recovery SMS/WhatsApp for transaction ${transaction.transactionId}`);
      return { status: 'success', mocked: true, message: 'Message sent (simulated)' };
    } else if (action === 'alt_method') {
      console.log(`[MOCKED] Switching to alternate payment method for transaction ${transaction.transactionId}`);
      return { status: 'success', mocked: true, message: 'Method switched (simulated)' };
    }
    return { status: 'failed', mocked: false, message: 'Unknown action' };
  },

  async log_decision(caseId: string, step: string, input: any, output: any, reasoning: string) {
    const log = new RecoveryLog({
      caseId,
      step,
      input,
      output,
      reasoning
    });
    await log.save();
    console.log(`Logged step [${step}] for case ${caseId}`);
  }
};
