# 01 — Architecture

## High-level flow (MVP scope: failed payments only)

```
Synthetic payment-failure event
        |
        v
  analyze_failure()          -> classifies likely failure reason
        |
        v
  calculate_recovery_score() -> probability + expected value of recovery
        |
        v
  choose_intervention()      -> picks action, CONSTRAINED by policy engine
        |
        v
  execute_recovery_action()  -> performs the action (real retry logic,
                                 MOCKED message/alt-payment-method send)
        |
        v
  stop_recovery() check      -> enforces max-retry / contact-cap / cancel rules
        |
        v
  log_decision()             -> writes an audit-trail entry (see schema below)
        |
        v
  Batch simulator aggregates results across N synthetic cases -> dashboard
```

## Core agent tools (implement as real functions with typed inputs/outputs,
## not as a single free-text LLM prompt — this is what makes it "agentic"
## rather than "a chatbot wrapper")

- `analyze_failure(transaction)` → `{ reason, confidence }`
- `calculate_recovery_score(transaction, customerHistory)` → `{ score, expectedValue }`
- `choose_intervention(transaction, score, policy)` → `{ action, justification }`
  - Must call the policy engine before returning; cannot choose an action the
    policy forbids.
- `execute_recovery_action(action, transaction)` → `{ status, mocked: bool }`
- `stop_recovery(caseHistory, policy)` → `{ shouldStop, reason }`
- `log_decision(caseId, step, input, output, reasoning)` → writes to
  `RecoveryLog` collection

## Data model (draft — agent should confirm/refine before building)

```
Transaction {
  id, customerId, amount, currency, status, failureReason?,
  attemptNumber, createdAt
}

CustomerHistory {
  customerId, priorSuccessfulPayments, priorFailedPayments,
  lifetimeValue, lastContactAt
}

RecoveryCase {
  id, transactionId, status (open/recovered/stopped),
  currentStep, createdAt, updatedAt
}

RecoveryLog {
  id, caseId, step, input, output, reasoning, timestamp
}
```

## Simulator

- Generates N synthetic `Transaction` + `CustomerHistory` records with a
  documented, reproducible generation method (seeded, so results are
  reproducible for the judges).
- Runs each through the full pipeline.
- Reports: total at-risk value, recovered value, recovery rate, action
  breakdown, and how many cases hit `stop_recovery`.
- Every report screen/output is labeled "Synthetic data" visibly.

## Dashboard (minimal, MVP)

- Summary numbers: at-risk value, recovered value, recovery rate, active
  cases.
- Case list with status.
- Click a case → shows its full `RecoveryLog` trail in order (this is the
  "audit trail" the judges are looking for — make it easy to find, not
  buried).

## Stretch: checkout abandonment
Reuse the same six tools and the same `RecoveryLog` schema — just a
different event source feeding into `analyze_failure`. Do not build a
parallel pipeline; if it needs one, that's a sign the MVP pipeline wasn't
generalized enough, and that's worth a decisions-log entry.
