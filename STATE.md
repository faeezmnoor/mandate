# STATE — mandate
<!-- layer: state · status: living · budget: 80 lines -->
verified: 2026-11-24 at 4b94c47a560ac1f0bb0e79709f20c782ce835894 by `bun test scripts/ && bun run scripts/mandate-check.ts .` on this tree after fix round 4 (exit 0; 997 passed, lint 0 FAIL, 0 WARN)   <!-- written last; COMMIT is the merge-base with the default branch (HARNESS.md §6), never the branch head -->

## Now
- 0.1.0: the rules (FOUNDATIONS.md and HARNESS.md), the Claude Code plugin (nine roles, fourteen skills, three hooks), the lint with its fixtures and bundle, gate-check, the generators, the scaffold, the templates and the public documents (README.md, docs/quick-start.md, the worked example, the architecture overview, docs/anatomy.md, docs/claude-code-and-models.md, CREDITS.md, CONTRIBUTING.md, SECURITY.md). The full verification passes on this tree: 997 tests, 0 failed; lint 0 FAIL, 0 WARN.
- Known gaps: the requirements without a full mechanism are listed in docs/roadmap.md, "Known gaps".

## Next
1. The roadmap's Later items, in the order docs/roadmap.md gives (waits on: nothing; two of them, rule ids for HARNESS.md and the install rule, wait on a decision record)

## Blocked
- nothing

## Direction in force
- FOUNDATIONS.md changes only by decision (decision 0002; FOUNDATIONS.md §9); version 0.7.0 (decision 0008, ruled by the owner on 2026-11-24) names HARNESS.md in its section references (decisions 0006, 0007).
- Mandate is described as a harness for Claude Code, and every document uses the field's terms (owner direction 2026-11-23; decision 0007, proposed); the self-description becomes the opening the owner approved on 2026-11-24 when the README changes (decision 0007 as amended).

## Owner items
- see docs/OWNER-QUEUE.md

## Measurements
<!-- filled by the orchestrator at CLOSE from the harness figures; builders leave this table alone -->
| Slice | Builder tokens | Reviewer tokens | Fix rounds |
| --- | --- | --- | --- |
| none yet | | | |
Owner minutes this week: not measured yet. Last cold-start test: not run yet.
