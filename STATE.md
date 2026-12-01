# STATE — mandate
<!-- layer: state · status: living · budget: 80 lines -->
verified: 2026-11-29 at 39848e330f80ad3c9499198031c3d017c444ea39 by `bun test scripts/ && bun run scripts/mandate-check.ts .` on the branch release (slice 041, the owner's answer A applied, not merged) on this commit's tree before this line was written (exit 0; 1247 pass, 0 fail; lint 0 FAIL, 0 WARN); the commit named is the merge-base with main

## Now
- 0.2.0: the rules (FOUNDATIONS.md and HARNESS.md), the Claude Code plugin (nine roles, fourteen skills, four hooks), the lint with its fixtures and bundle, gate-check, the generators, the scaffold, the templates and the public documents (README.md, docs/quick-start.md, the worked example, the architecture overview, docs/anatomy.md, docs/claude-code-and-models.md, CREDITS.md, CONTRIBUTING.md, SECURITY.md). The full verification passes on this tree; the verified line gives its counts.
- The repository is private on GitHub and no version is tagged ("Visibility: public" in docs/README.md is the setting the lint checks against, not the state on GitHub); publishing it is a separate decision of the owner, taken after a pre-flight check.
- Merged: slice 040 (baea64b): the settings template every scaffold writes, rule H10, decision 0001 accepted when the owner gives the stack, the decision brief template; slice 042 (f581997): one written path at Minimal, docs/design/words.md at Standard with a user interface, no write through a symbolic link, the challenger's history scan; slice 043 (39848e3): the new lint rows (S1 reading Visibility, S2 under docs/, S4 in records, A4, ST4), the version notice and fleet-check's columns.
- Built and approved, ready to merge once the answer step's commit is reviewed: slice 041 on the branch release (draft pull request 14, branch release-held): version 0.2.0 on every version line in one commit, decision 0009 accepted (FOUNDATIONS.md names no version number), the upgrade steps (docs/quick-start.md section 6), the issue and pull-request templates, the lint reading regular files only, and the scaffold printing `updated`; review rounds 1 to 4 answered. The owner approved the release and the tag v0.2.0 on 2026-11-29 (answer A). Nothing is merged or tagged yet.
- Known gaps: the requirements without a full mechanism are listed in docs/roadmap.md, "Known gaps".

## Next
1. Slice 041: a review of the answer step's commit in both review lanes, this tree on release-held with CI passing on it, then the merge of pull request 14 and the tag v0.2.0 on the merge commit, as the owner approved (waits on: the two reviews and CI).
2. The roadmap's Later items, in the order docs/roadmap.md gives. The first is the two lint groups not built yet, Planning and Design (waits on: nothing). Two later items, rule ids for HARNESS.md and the install rule, each wait on a new decision record.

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
