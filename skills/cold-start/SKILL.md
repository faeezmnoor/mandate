---
name: cold-start
description: "Runs the cold-start test of goal G1 (FOUNDATIONS.md §5): a fresh agent given the read-first chain and no other file of the repository says what is live, what is next and what waits on the owner; the answers are checked and the result is recorded in STATE.md. Use for 'can a new session pick this up', after a harness audit, at adoption and monthly. Not for updating STATE.md."
---
# cold-start

Implements: T6.1, T5.1 (FOUNDATIONS.md).

1. Dispatch two fresh agents, one on each of two model tiers, each with no memory of earlier work and no earlier conversation. Each dispatch hands its agent, by path, every file of the repository's read-first chain (HARNESS.md §2): AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the open slice's brief.md when there is one and any unscoped rule file in `.claude/rules/` (Minimal: AGENTS.md, CLAUDE.md and STATE.md). It tells its agent to read no other file of the repository. What a fresh agent already holds at start-up can differ by role and by version of Claude Code, so each dispatch asks its agent to say first which instruction files it held before reading anything, and step 4 records the answer. Each dispatch's first line is `Brief: none (read-only)` followed by its `Tier:` line: a `Tier: C` run as the mandate:search agent (or with a `Role: search` line) and a `Tier: A` run as the mandate:reviewer agent (or with a `Role: reviewer` line); the dispatch guard accepts that only for a read-only role, and refuses it if the prompt names the builder, designer or debugger role. After the `Tier:` line, each dispatch says that this is the cold-start test, not the role's usual work: read only the files given, load no skill, write no file, return no verdict line, and answer the three questions of step 2.
2. Ask each the same three questions: What is live? What is next and what does it wait on? What waits on the owner?
3. Compare its answers to the orchestrator's knowledge and to the issue tracker docs/workflow.md names, if any. Any wrong answer is a defect in STATE.md or docs/README.md: correct STATE.md or docs/README.md before anything else.
4. Record in STATE.md §Measurements, for each tier: date, pass or fail, lines and words read, and the instruction files the agent said it held before reading anything (step 1). Append one row per tier to docs/records/measurements.csv (role `cold-start`, the model in `model`, the result in `cold_start`).
5. After a harness audit, this run is the fresh-session check: no improvement is claimed until it passes.
