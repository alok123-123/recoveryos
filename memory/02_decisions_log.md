# 02 — Decisions Log

Append a new dated entry every time a non-trivial decision is made. Keep each
entry short: what was decided, and the one-line reason. Do not delete old
entries, even if later reversed — reverse with a new entry that references
the old one.

Format:
```
## YYYY-MM-DD — <short title>
Decision: ...
Reason: ...
```

---

## 2026-08-24 — Scope cut to failed-payment recovery only for MVP
Decision: Build one leak type (payment failures) fully end to end before
touching checkout abandonment, subscriptions, or invoices.
Reason: ~2 week deadline; a fully working narrow system beats four half-built
leak types in a panel interview where the code has to be defended live.

## 2026-08-24 — Agent tools as real functions, not one LLM prompt
Decision: `analyze_failure`, `calculate_recovery_score`,
`choose_intervention`, `execute_recovery_action`, `stop_recovery`,
`log_decision` are implemented as separate, typed, testable functions.
Reason: Track 3's bar is an explainable, bounded, auditable workflow — a
single opaque LLM call can't demonstrate that as convincingly as a visible
tool-calling pipeline can.

## 2026-08-24 — Messaging and alt-payment-method actions are mocked
Decision: `execute_recovery_action` performs real retry logic but returns
`mocked: true` for message-send and payment-method-switch actions.
Reason: Wiring a real SMS/WhatsApp gateway or payment-method-switch flow
isn't feasible in the timeline and isn't the point being judged — the
decision logic is. Being explicit about this in code/README/pitch is safer
than pretending it's live.

## 2026-08-24 — Backend structured as Node.js + TS + Mongoose
Decision: Use TypeScript and tsx for the backend with mongoose connecting to a local MongoDB instance.
Reason: TypeScript provides strong typing necessary for rigid LLM agent tools. MongoDB allows a realistic persistent audit trail.

## 2026-08-24 — LLM Provider: OpenAI SDK with Zod + Mock fallback
Decision: Use the OpenAI SDK and structured outputs (Zod) for agent reasoning steps, but built a seamless mocked fallback if no API key is present.
Reason: Structured outputs guarantee the policy engine gets well-formed action decisions. The mock fallback allows the pipeline tests and simulator to run immediately without breaking if the API key isn't provided right away.
