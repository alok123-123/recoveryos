# RecoveryOS

An AI agent that detects revenue at risk from failed payments, decides on a
bounded recovery action, executes it, and logs an auditable decision trail.
Built for the Razorpay AI Buildathon — Track 3: AI Revenue Recovery.

## Status
Early build. See `memory/03_progress_tracker.md` for current state.

## Why this exists
Razorpay's Track 3 brief asks for an agent that detects revenue at risk,
picks the right intervention, and executes a bounded recovery workflow —
with measured results, stopping rules, and an audit trail. RecoveryOS
targets that directly, starting narrow (failed payments only) so the whole
loop is real and defensible rather than broad and half-built.

## What's real vs. mocked
See `memory/04_constraints_and_guardrails.md` for the full table. Short
version: the decision pipeline, policy engine, retries, and audit trail are
real and run against synthetic data; message-sending and payment-method
switching are mocked and clearly marked as such.

## Project memory
This repo keeps a `memory/` folder as the persistent source of truth for
scope, architecture, decisions, and progress — independent of whichever
coding agent (Antigravity, Claude Code, Cursor, etc.) is being used to build
it. `AGENTS.md` at the project root is auto-loaded by Antigravity (and
readable by most other agent tools) and tells whatever agent is running to
read `memory/` before doing anything else, so switching tools mid-build
doesn't lose context.

## Stack
React + Tailwind (frontend), Node.js + Express (backend), MongoDB
(database), LLM API with tool-calling (agent reasoning), Razorpay test-mode
API shapes for realism. Deployment: Vercel + Render/Railway.

## Setup
_(fill in once the project scaffolding exists — package.json scripts, env
vars, how to run the synthetic data generator and simulator)_
