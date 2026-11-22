<!-- layer: knowledge · status: living (while open) · verified: 2026-11-22 · budget: 200 lines -->
# 001 · add-length-units — task brief
Status: CLOSED. Merged to main as 7687505; the folder moved to docs/records/slices/ at close.
Source: spec.md, plan.md; decision 0001; AGENTS.md §2, §4.

## Intake (written by the orchestrator before the planner is dispatched; the planner leaves it unchanged)
Tier: B because the change touches no security, privacy, money, migration, access rule or public claim (FOUNDATIONS.md T7.3), assigned by the orchestrator. The dispatch prompt repeats this line.
Goal, restated: a person types `bun src/cli.ts <value> <from> <to>` with each unit one of m, km, mi, ft, and reads the converted value on one line. An unknown unit or a value that is not a number is refused with one line of explanation and exit code 1. · Confirmed by the owner: 2026-11-22, "yes, those four units"
Assumptions: miles are international miles of 1,609.344 m and feet are 0.3048 m (verified: the 1959 international yard and pound agreement, which defines the yard as 0.9144 m); five decimal places are enough for display (inferred).
In scope: src/convert.ts, src/cli.ts, their tests, README.md "Use it", docs/architecture/overview.md.    Out of scope: other quantities (mass, temperature), unit aliases such as "metre".    Stop if: a unit needs an offset rather than a factor.
Done when: (1) `bun src/cli.ts 5 km mi` prints `3.10686`; (2) every pair of the four units round-trips to within 1e-9; (3) `bun src/cli.ts 5 km parsec` exits 1 with a one-line message on standard error; (4) the full verification command exits 0.

## Open questions (written first by the planner; ruled by the orchestrator before build)
| Id | Question | Recommended answer | Ruling |
| --- | --- | --- | --- |
| Q1 | How many decimal places does the command print? | Five, trailing zeros removed: enough for a length typed by hand, and the function itself returns the full value (inferred) | as recommended |
| Q2 | Are unit names case-sensitive? | Yes, lower case only: "Mm" and "mm" differ in SI, so folding case would be wrong once more units arrive | as recommended |

## Rules that apply (copied in, with source)
- Full verification (the gate for "done"): `bun test && bun .standard/standard-check.mjs .` (AGENTS.md §2)
- Stay inside the task named in the brief. Report a needed scope change; do not make it. (AGENTS.md §4)

## Approved wording
- error, unknown unit: "unknown unit: <name> (use m, km, mi or ft)"
- error, bad value: "not a number: <value>"

## Files to read (only these)
- AGENTS.md:1-35 — commands and boundaries
- docs/architecture/overview.md:1-55 — the template this slice fills

## Carry-overs from earlier slices
- none (first slice)

## Decisions already made (do not reopen)
- TypeScript on Bun, no dependencies (0001)

## Report
Fixed format, under 300 words: Verdict · Commits · Gates met/total · Findings · Decisions I made (verified/inferred) · Needs the owner.
