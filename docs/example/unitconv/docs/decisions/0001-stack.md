---
status: accepted
date: 2026-11-22
decision-makers: the orchestrator
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# Stack and runtime

## Context and problem statement
The repository needs a runtime that runs TypeScript and tests without a build step, because its only purpose is to be read. Mandate's own scripts already require Bun, so a reader who can run the standard check already has it.

## Considered options
- A. TypeScript on Bun with no dependencies.
- B. TypeScript on Node.js with a test framework from npm.

## Decision outcome
Option A: Bun runs `src/cli.ts` and `bun test` directly, and the repository has no package.json to keep current. The consequence is that the example runs wherever the standard check runs.

## Consequences
- Good: no install step and no dependency to audit.
- Bad: a reader on Node.js alone cannot run the example without installing Bun.
