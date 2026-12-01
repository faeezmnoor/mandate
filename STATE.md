# STATE — mandate
<!-- layer: state · status: living · budget: 80 lines -->
verified: 2026-12-01 at d431aac0f05b7aaf813917a70e4912d6789e5b19 by `bun test scripts/ && bun run scripts/mandate-check.ts .` on this commit's tree before this line was written (exit 0; 1247 pass, 0 fail; lint 0 FAIL, 0 WARN); the commit named is the merge of slice 041 on main, tagged v0.2.0

## Now
- 0.2.0: the rules (FOUNDATIONS.md and HARNESS.md), the Claude Code plugin (nine roles, fourteen skills, four hooks), the lint with its fixtures and bundle, gate-check, the generators, the scaffold, the templates and the public documents (README.md, docs/quick-start.md, the worked example, the architecture overview, docs/anatomy.md, docs/claude-code-and-models.md, CREDITS.md, CONTRIBUTING.md, SECURITY.md). The full verification passes on this tree; the verified line gives its counts.
- The repository is private on GitHub ("Visibility: public" in docs/README.md is the setting the lint checks against, not the state on GitHub); publishing it is a separate decision of the owner, taken after a pre-flight check. Version 0.2.0 is tagged `v0.2.0` on d431aac, as the owner approved on 2026-11-29.
- Merged: slice 040 (baea64b): the settings template every scaffold writes, rule H10, decision 0001 accepted when the owner gives the stack, the decision brief template; slice 042 (f581997): one written path at Minimal, docs/design/words.md at Standard with a user interface, no write through a symbolic link, the challenger's history scan; slice 043 (39848e3): the new lint rows (S1 reading Visibility, S2 under docs/, S4 in records, A4, ST4), the version notice and fleet-check's columns.
- Merged: slice 041 (d431aac, pull request 15): version 0.2.0 on every version line, decision 0009 accepted (FOUNDATIONS.md names no version number), the upgrade steps (docs/quick-start.md section 6), the issue and pull-request templates, the lint reading regular files only, and the scaffold printing `updated`. Both review lanes approved the merged tree and its check passed on the merge commit.
- Known gaps: the requirements without a full mechanism are listed in docs/roadmap.md, "Known gaps".

## Next
1. A project on 0.1.0 moves to 0.2.0 by the upgrade steps (docs/quick-start.md section 6) and the CHANGELOG's "Adopters must" list (waits on: nothing here; each project does it in its own pull request).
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
Owner minutes this week: not measured yet. Last cold-start test: 2026-12-01, pass on both tiers.
- 2026-12-01, after 0.2.0 merged, tier C (haiku) and tier A (opus): pass; 144 lines, 1,895 words read. Both said what is live, what is next, what waits on the owner and the full verification command. Both pointed at the verified line, which then still named the run before the merge; it is rewritten in the same change. Both tiers held the user-level instruction file and the memory index before reading.
- 2026-11-24, two runs on both tiers: the first failed ("what waits on the owner" could not be answered from this file), corrected the same day; the second passed.
