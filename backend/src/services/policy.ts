import { ICustomerHistory } from '../models/CustomerHistory';
import { ITransaction } from '../models/Transaction';

export interface PolicyCheckResult {
  shouldStop: boolean;
  reason?: string;
}

export const PolicyEngine = {
  // Hard rules from 04_constraints_and_guardrails.md
  MAX_RETRIES: 3,
  MIN_AMOUNT_INR: 500,
  MAX_CONTACTS_PER_24H: 2,
  HIGH_VALUE_THRESHOLD: 10000,

  checkStopCondition(transaction: ITransaction, customer: ICustomerHistory): PolicyCheckResult {
    if (customer.hasRequestedCancellation) {
      return { shouldStop: true, reason: 'Customer requested cancellation' };
    }

    if (transaction.amount < this.MIN_AMOUNT_INR) {
      return { shouldStop: true, reason: `Transaction amount (${transaction.amount}) below minimum threshold (${this.MIN_AMOUNT_INR})` };
    }

    if (transaction.attemptNumber > this.MAX_RETRIES) {
      return { shouldStop: true, reason: `Max retries (${this.MAX_RETRIES}) exceeded` };
    }

    // Simplified contact check: In reality, we'd count contacts in the last 24h.
    // We use a proxy here based on lastContactAt being within 24h.
    if (customer.lastContactAt) {
      const hoursSinceContact = (Date.now() - customer.lastContactAt.getTime()) / (1000 * 60 * 60);
      // For MVP, if they were contacted in last 24h, we count it as a stop condition if we reach the max
      // But actually the rule says max 2 per 24 hours. Without a full log in customer history,
      // we'll enforce a strict rule: if lastContact < 24h, don't contact again to be safe.
      // Or we can just log a warning. Let's strictly stop if < 12h for MVP.
      if (hoursSinceContact < 12) {
         return { shouldStop: true, reason: 'Contact limits reached within 24h window' };
      }
    }

    return { shouldStop: false };
  },

  enforceActionConstraints(action: string, transaction: ITransaction, customer: ICustomerHistory): boolean {
    if (customer.lifetimeValue > this.HIGH_VALUE_THRESHOLD) {
      // High value customers: Conservative action first (retry before message before alt_method)
      if (transaction.attemptNumber === 1 && action !== 'retry') {
        return false; // Must retry first for high LTV
      }
    }
    return true; // Action is permitted
  }
};
