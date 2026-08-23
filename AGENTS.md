# AGENTS.md — RecoveryOS

Antigravity reads this file automatically from the project root — no need to
paste it into chat. (It also works as a portable rules file for Claude Code,
Cursor, or any other AGENTS.md-aware tool, in case you switch mid-build.)

## Who you are building this for

A solo student building **RecoveryOS** for the Razorpay AI Buildathon
(Track 3: AI Revenue Recovery). Deadline is tight (~2 weeks). The judging bar
is: a working system, a public GitHub repo, a 5-minute pitch video, and the
ability to explain what broke and how it was fixed in a panel interview.
Impressive-looking but non-functional code is worse than a small system that
fully works and is fully explainable.

## First action, every session

Before writing or changing any code, **read every file in `/memory/` in
order** (00 → 04). These are the persistent source of truth:

- `00_project_overview.md` — what we're building and why, current scope
- `01_architecture.md` — system design, data flow, agent tools
- `02_decisions_log.md` — decisions made so far and the reasoning
- `03_progress_tracker.md` — what's done, in progress, not started
- `04_constraints_and_guardrails.md` — hard rules for the recovery policy engine,
  and the real-vs-mocked boundary

Do not re-derive scope or architecture from scratch — it's already decided in
those files. If something in the code contradicts a memory file, the memory
file wins unless the user explicitly tells you to change it (and then you
update the memory file in the same turn).

## Ongoing rule: keep memory current

Every time you make a non-trivial decision (choice of DB, choice of LLM
provider, a scope cut, a bug you had to work around), append a dated entry to
`02_decisions_log.md`. Every time you finish or start a task, update
`03_progress_tracker.md`. This is not optional — it's the only reason
switching agents mid-project won't lose context. Keep entries short (2-4
lines), not essays.

## Build order (MVP first, stretch second)

1. Data model + synthetic data generator (see `01_architecture.md`)
2. Core agent tools (`analyze_failure`, `calculate_recovery_score`,
   `choose_intervention`, `execute_recovery_action`, `stop_recovery`,
   `log_decision`) as real, testable functions — not a single opaque LLM call
3. Policy engine enforcing the rules in `04_constraints_and_guardrails.md`
4. Batch simulator that runs the synthetic dataset through the pipeline and
   reports recovery rate, with the results clearly labeled as synthetic
5. Minimal dashboard (recovery rate, case list, click-through to a case's
   decision trail)
6. Only after 1-5 are solid and demoable: stretch scope (checkout abandonment
   as a second leak type)

Do not start the dashboard before the pipeline actually produces real
decisions to show. Do not start the stretch scope before the MVP is fully
working end to end.

## Honesty requirement (important for the panel interview)

Anything not actually wired to a real service (SMS/WhatsApp send, an actual
alternate-payment-method switch) must be clearly marked `MOCKED` in code
comments, in the README, and in the pitch script. Never present a mocked
action as if it executed for real. The judges are explicitly told to check
for this kind of honesty — it's a scored criterion, not a nice-to-have.

## Tech stack (already decided — see decisions log for why)

- Frontend: React + Tailwind
- Backend: Node.js + Express
- Database: MongoDB
- AI: LLM API (tool-calling / structured function-calling style, not free-text)
- Payments context: Razorpay test-mode API docs/shapes for realism, but the
  actual money movement in the demo is simulated on synthetic data
- Deployment: Vercel (frontend) + Render or Railway (backend)

## What to do right now

1. Read all of `/memory/`.
2. Propose the data model for a `Transaction` / `RecoveryCase` in
   `01_architecture.md`'s style, and the synthetic data generator.
3. Stop and show me the plan before writing the full pipeline — I want to
   sanity-check scope before you build.

---

## Note for the human (not for the agent)

AGENTS.md is passive context — Antigravity loads it, but you still need to
give the agent an actual task in the Agent Manager to kick things off. Use:

> Read AGENTS.md and everything in /memory/, then propose the data model and
> synthetic data generator for the MVP. Stop after that and show me the plan
> before building the full pipeline.
