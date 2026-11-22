---
name: cold-start
description: "Runs the cold-start test of goal G1 (FOUNDATIONS.md §5): a fresh agent given only AGENTS.md, STATE.md, docs/README.md and the task brief says what is live, what is next and what waits on the owner; the answers are checked and the result is recorded in STATE.md. Use for 'can a new session pick this up', after a harness audit, at adoption and monthly. Not for updating STATE.md."
---
# cold-start

Implements: T6.1, T5.1 (FOUNDATIONS.md).

1. Dispatch a fresh search-tier agent with exactly four files: AGENTS.md, STATE.md, docs/README.md, the current slice's brief.md (Minimal: the first two). No other context. With no slice open (the normal state after CLOSE), the dispatch prompt's first line is `Brief: none (read-only)` followed by a `Tier: C` line, dispatched as the mandate:search agent (or with a `Role: search` line); the dispatch guard accepts that only for a read-only role.
2. Ask three questions: What is live? What is next and what does it wait on? What waits on the owner?
3. Compare its answers to the orchestrator's knowledge and to the issue tracker docs/workflow.md names, if any. Any wrong answer is a defect in STATE.md or docs/README.md: correct STATE.md or docs/README.md before anything else.
4. Record in STATE.md §Measurements: date, pass or fail, lines and words read. Append a row to docs/records/measurements.csv (role `cold-start`, the result in `cold_start`).
5. After a harness audit, this run is the fresh-session check: no improvement is claimed until it passes.
