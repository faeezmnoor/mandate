# STATE — mandate
<!-- layer: state · status: living · budget: 80 lines -->
verified: 2026-11-26 at baea64b8c4e4462ddfa650f09978e0098aa462cf by `bun test scripts/ && bun run scripts/mandate-check.ts .` on the branch paths-clean (slice 042) after review fix round 2, at its last commit before this line f3da41d (exit 0; 1174 pass, 0 fail; lint 0 FAIL, 0 WARN); the commit is the merge-base with main

## Now
- 0.1.0: the rules (FOUNDATIONS.md and HARNESS.md), the Claude Code plugin (nine roles, fourteen skills, three hooks), the lint with its fixtures and bundle, gate-check, the generators, the scaffold, the templates and the public documents (README.md, docs/quick-start.md, the worked example, the architecture overview, docs/anatomy.md, docs/claude-code-and-models.md, CREDITS.md, CONTRIBUTING.md, SECURITY.md). The full verification passes on this tree; the verified line gives its counts.
- The repository is private on GitHub and no version is tagged ("Visibility: public" in docs/README.md is the setting the lint checks against, not the state on GitHub); publishing it is a separate decision of the owner, taken after a pre-flight check.
- Merged: slice 040 (baea64b): a settings template every scaffold writes (deny what no agent does, ask before each release action; docs/permissions.md says what it misses), rule H10 for a template placeholder left unfilled, decision 0001 accepted when the owner gave the stack, a decision brief template with "No answer", a scaffold's first commit at 0 FAIL, and two edge cases of the dispatch guard; review findings fixed in three rounds (the third documents only); the round 4 words review and the real-session test of the settings are next.
- Built, not merged: slice 042 on the branch paths-clean: one written path at the Minimal profile (the deliver skill's section, an AGENTS.md that names no missing file, the audit line in its header), docs/design/words.md at Standard with a user interface, no scaffold or generator write through a symbolic link, a scaffold after `git init` at 0 FAIL, the notes and gates templates with the orchestrator's decisions, gate lines and dispatch costs, one report form to the owner, and the challenger's history scan before going public; fix round 1 is applied.
- Known gaps: the requirements without a full mechanism are listed in docs/roadmap.md, "Known gaps".

## Next
1. The roadmap's Later items, in the order docs/roadmap.md gives. The first is the two lint groups not built yet, Planning and Design (waits on: nothing). Two later items, rule ids for HARNESS.md and the install rule, each wait on a new decision record.

## Blocked
- nothing

## Direction in force
- FOUNDATIONS.md changes only by decision (decision 0002; FOUNDATIONS.md §9); version 0.7.0 (decision 0008, ruled by the owner on 2026-11-24) names HARNESS.md in its section references (decisions 0006, 0007).
- Every document uses the field's terms (owner direction 2026-11-23; decision 0007, accepted), and Mandate describes itself in the opening the owner approved and amended on 2026-11-24, with two further clauses true at the smallest size, with which README.md opens (decision 0007 as amended).

## Owner items
- none open in docs/OWNER-QUEUE.md. The decision to publish reaches the owner only after the pre-flight check, which has not been run.

## Measurements
<!-- filled by the orchestrator at CLOSE from the harness figures; builders leave this table alone -->
| Slice | Builder tokens | Reviewer tokens | Fix rounds |
| --- | --- | --- | --- |
| none yet | | | |
Owner minutes this week: not measured yet. Last cold-start test: 2026-11-24, pass on both tiers at the second run.
- Run 1, tier C (haiku) and tier A (opus): fail; 142 lines, 1,564 words read. "What waits on the owner" could not be answered: this file only pointed to docs/OWNER-QUEUE.md. Corrected here the same day.
- Run 2, tier C and tier A: pass; 144 lines, 1,666 words read. Both tiers held the user-level instruction file and the memory index before reading; tier A also held its role file and connector instructions.
