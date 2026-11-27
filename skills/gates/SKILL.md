---
name: gates
description: "Gate-ledger discipline in a repository that uses Mandate: a slice's gates.md is written before code, each gate a runnable CHECK with a decisive EXPECT, and EVIDENCE is stamped only by the gate-check script; a slice is done only when the script certifies every gate. Load it before any build, fix or harness change. Not for judging a diff or a screen."
---
# gates

Implements: T5.3, T5.4 (FOUNDATIONS.md).

1. The planner writes `docs/slices/<id>-<slug>/gates.md` from the plan's skeleton, before any code. A builder may add gates before it writes code and never removes or weakens one. Each gate: a runnable CHECK, a decisive EXPECT (exit 0 and zero failed; never "exactly N passed"; never a match when the command itself fails to run), an empty EVIDENCE column.
2. Only the gate-check script writes EVIDENCE (the project's own when docs/workflow.md names one, else the copy vendored beside the lint, `bun .mandate/gate-check.mjs <ledger>`, else the plugin's, `bun ${CLAUDE_PLUGIN_ROOT}/scripts/gate-check.ts <ledger>`; run it from the slice's worktree, or pass the ledger's path inside that worktree; it needs Bun, git and bash, and under another runtime it stops with exit 5 saying it needs Bun), by re-running CHECK at the current commit and stamping the commit, the time and the exit code. It exits 2, before it runs any CHECK, when an EVIDENCE entry is not empty and not in the stamp form (a hand edit); a hand-typed stamp in the stamp form is not detected. The Stop hook refuses to let the agent finish its response on a slice branch while a gate is unmet, on a close branch without a committed STATE.md change, and on a detached HEAD holding commits that are not on the default branch (SECURITY.md gives the rest). The lint, mandate-check, does not read EVIDENCE (not yet built; HARNESS.md §11).
3. The last two gates are always: the full verification command from AGENTS.md §2 exits 0 at the final commit; each review file holds its `VERDICT:` line.
4. Every new check is proven by seeding the defect it should catch and watching it fail; record the seeded-defect run as a gate.
5. Every gate is re-stamped at the final commit, because a stamp at an earlier commit does not certify the changes made after it; the Stop hook does not check this, since it accepts a stamp at any commit in HEAD's history.
6. Checks never depend on the real clock, core count or runtime version; pin both sides to one source.
