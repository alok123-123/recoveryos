# 04 — Constraints & Guardrails

These are hard rules. `choose_intervention` must consult them and cannot
override them. If a rule needs to change, log it in `02_decisions_log.md`
first, then change it here — don't silently drift.

## Policy engine rules (defaults — tune as needed, but log any change)
- Maximum automated retries per transaction: 3
- Minimum transaction amount eligible for automated recovery: ₹500
- Maximum customer contact attempts: 2 per 24 hours
- Immediate stop condition: customer has requested cancellation
- High-value customer threshold (> ₹10,000 lifetime value): requires the
  most conservative action first (retry before message; message before
  alt-payment-method switch)
- Every `choose_intervention` call must produce a human-readable
  `justification` string — "no reasoning given" is not an acceptable output

## Real vs. mocked — must stay visible everywhere
| Action | Status |
|---|---|
| Payment retry | REAL logic, run against synthetic/test-mode data |
| Recovery message (SMS/WhatsApp) | MOCKED — logged as if sent, not actually sent |
| Alternate payment method switch | MOCKED — logged as if offered, not actually wired |
| Stop / do-not-contact | REAL logic |
| Audit log entry | REAL — every step, every case |

Rule: any UI element, README line, or pitch sentence describing a mocked
action must say so. No exceptions, even for demo polish.

## Data honesty
- All financial figures shown anywhere in the app (recovered ₹, recovery
  rate, at-risk ₹) come from the synthetic data generator in this project.
- The dashboard and any exported report must visibly label these as
  synthetic/simulated, not implied to be real merchant data.
- The synthetic data generator's method must be documented in the README so
  a judge could reproduce the numbers.
