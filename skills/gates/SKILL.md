---
name: gates
description: "Gate-ledger discipline on Mandate: a slice's gates.md is written before code, each gate a runnable CHECK with a decisive EXPECT, and EVIDENCE is stamped only by the gate-check script; a slice is done only when the script certifies every gate. Load it before any build, fix or harness change. Not for judging a diff or a screen."
---
# gates

Implements: T5.3, T5.4 (FOUNDATIONS.md).

1. The planner writes docs/slices/<id>/gates.md from the plan's skeleton, before any code. A builder may add gates before it writes code and never removes or weakens one. Each gate: a runnable CHECK, a decisive EXPECT (exit 0 and zero failed; never "exactly N passed"; never a match when the command itself fails to run), an empty EVIDENCE column.
2. Only the gate-check script writes EVIDENCE, by re-running CHECK at the current commit and stamping commit and time: the project's own when docs/workflow.md names one, otherwise `bun <plugin root>/scripts/gate-check.ts`. It exits 2 on a hand-edited stamp, and on a slice/* branch the Stop hook refuses to end the session while any gate is unstamped or stamped at a commit that is not an ancestor of HEAD. mandate-check does not read EVIDENCE (not yet built; HARNESS.md §11).
3. The last two gates are always: the full verification command from AGENTS.md §2 exits 0 at the final commit; each review file holds its `VERDICT:` line.
4. Every new check is proven by seeding the defect it guards against and watching it fail; record the seeded-defect run as a gate.
5. A gate stamped at an earlier commit than the one it certifies is unmet.
6. Checks never depend on the real clock, core count or runtime version; pin both sides to one source.
7. The Stop hook refuses to end a slice whose gates.md has unmet gates.
