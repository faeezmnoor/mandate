<!-- layer: knowledge · status: living · verified: 2026-11-22 -->
# Worked example: unitconv

[unitconv/](unitconv/) is a small repository kept here in full: a command-line converter of lengths between metres, kilometres, miles and feet, scaffolded at the standard profile and taken through one slice, slice 001, from intake to close. It shows what each file holds once real work has passed through it. Run mandate-check on it from the root of this repository:

```text
$ bun run scripts/mandate-check.ts docs/example/unitconv
| file | line | rule | spec | level | message |
| --- | --- | --- | --- | --- | --- |

0 FAIL, 0 WARN
```

## How it was made

The files are reproduced by a replay script: it creates the repository with `scripts/scaffold.ts`, commits each file version in order, and runs every test, seeded defect, gate-check and lint live, so every output and stamp in the files comes from a command that ran. No pull request, CI run or separate subagent was involved; the merges are local squash merges, and the owner's confirmation on the brief's Goal line is part of the replayed text. In normal use each role is a separate subagent, and the review comes from an agent that did not build the work (FOUNDATIONS.md T5.2). The files were then copied here without `.git` and without `.mandate/`, which is a copy of dist/mandate-check.mjs.

The intake exchange, with the request as docs/quick-start.md gives it and the reply as the brief's Goal line records it:

```text
You:          Build this: unitconv <value> <from> <to> converts a length between m, km, mi and ft.
Orchestrator: (writes the intake section of the brief) Goal, restated: a person types
              `bun src/cli.ts <value> <from> <to>` ... Confirm or correct.
You:          yes, those four units
```

## The files, in the order the work touched them

**Scaffold and entry files.** [README.md](unitconv/README.md), [AGENTS.md](unitconv/AGENTS.md) and [docs/workflow.md](unitconv/docs/workflow.md) were filled from the templates: AGENTS.md section 2 names the one full verification command, `bun test && bun .mandate/mandate-check.mjs .`; docs/workflow.md declares that the repository has no irreversible actions and no owner names. [Decision 0001](unitconv/docs/decisions/0001-stack.md) records the stack, with Node.js and an npm test framework as the option not taken.

**Intake.** The top section of the [brief](unitconv/docs/records/slices/001-add-length-units/brief.md) is the orchestrator's: tier B with its reason, the goal restated, two assumptions (one verified against the definition of the international yard), scope, a stop condition and four checkable conditions for done.

**Plan.** The planner's two open questions follow in the brief, each with a recommended answer and a ruling. [spec.md](unitconv/docs/records/slices/001-add-length-units/spec.md) turns the done conditions into acceptance criteria AC-1 to AC-4, each pointing at the gate that proves it. [plan.md](unitconv/docs/records/slices/001-add-length-units/plan.md) records what was looked up and how one source changed the approach: because the factors are exact decimals, the test can assert that one mile is 1609.344 m exactly. [tasks.md](unitconv/docs/records/slices/001-add-length-units/tasks.md) lists four tasks against the criteria.

**Gate ledger.** [gates.md](unitconv/docs/records/slices/001-add-length-units/gates.md) was committed before any code. G4 is a seeded defect: it copies HEAD to a scratch folder, changes the mile factor, and passes only if the tests then fail. G6 reads the review's verdict line.

**Build.** [src/convert.test.ts](unitconv/src/convert.test.ts) was committed with [src/convert.ts](unitconv/src/convert.ts) after it had first been run alone and failed; then [src/cli.ts](unitconv/src/cli.ts), the README's "Use it" line and the [architecture overview](unitconv/docs/architecture/overview.md). The builder's decisions, each tagged verified with the command that showed it, are in [notes.md](unitconv/docs/records/slices/001-add-length-units/notes.md).

**Review, round 1.** Only the correctness review lane ran, because [plan.md](unitconv/docs/records/slices/001-add-length-units/plan.md) lists only that review lane: the change has no screen, no stored data and no user-facing text beyond two error messages fixed in the brief. The [correctness review](unitconv/docs/records/reviews/001-add-length-units-correctness.md) seeded six defects. Four failed the tests, one (two decimal places in place of five) was caught only by gate G1, and one survived: with the not-a-number check deleted, `bun src/cli.ts abc km mi` printed `NaN` and exited 0 while every test and gate passed. The verdict was BLOCK.

**Fix round and review, round 2.** One commit added [src/cli.test.ts](unitconv/src/cli.test.ts), which runs the command line for a bad value and for missing arguments. The [second review](unitconv/docs/records/reviews/001-add-length-units-correctness-r2.md) seeded again the two faults the tests had missed (S5 and S6); both now fail the tests, and the verdict is APPROVE. G6 was changed to read the round-2 record, with a note under the ledger saying why.

**Gates stamped.** gate-check ran all six gates at the slice's last commit before the stamps were committed, 6fa2621 ("001 gates: G6 reads the round-2 review record"), and wrote each stamp in the EVIDENCE column as the commit, the time and the exit code; G3 expects exit 1 with the approved error message.

**Ship and close.** The repository has no remote, so the pull request and its CI run were replaced by a local squash merge after the full verification command passed (docs/quick-start.md, Ship, without a remote). The close then ran on its own branch: the slice folder moved to docs/records/slices/, [STATE.md](unitconv/STATE.md) gained the merged change under Now and a verified line naming the merge commit, and the [roadmap](unitconv/docs/roadmap.md), [change log](unitconv/CHANGELOG.md) and [measurements](unitconv/docs/records/measurements.csv) were updated. Token counts were not recorded, and the files say so.

## What to compare with your own first slice

- The brief's intake section exists before the planner's questions, and the owner's confirmation is written on the Goal line.
- gates.md is in a commit earlier than the first code commit (`git log --follow` on both shows it).
- Every stamp in the EVIDENCE column comes from gate-check, never typed text.
- A review that finds nothing should still list its seeded defects and which of them were caught.
- After the close, docs/slices/ holds only `_template/` and STATE.md's verified commit is on the default branch.
