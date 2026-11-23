<!-- layer: records · status: record · verified: 2026-11-23 -->
# 001 · add-length-units — review, correctness review lane

Subject: branch slice/001-add-length-units at 4470ec2. Read: brief.md, spec.md, notes.md, gates.md, src/convert.ts, src/convert.test.ts, src/cli.ts.

VERDICT: BLOCK

## Findings

### P2 · confidence 95 · a value that is not a number is accepted when its check is removed, and nothing notices (src/cli.ts:8)
spec.md lists `bun src/cli.ts abc km mi` → "not a number: abc", exit 1, as an edge case, but no test and no gate runs the command line with a bad value. Seed S6 below removed the check: the command printed `NaN` and exited 0, and every test and gate still passed. Fix: a test that runs src/cli.ts with `abc` and with two arguments and asserts the message and the exit code.

## Seeded defects (each in a scratch copy of 4470ec2, restored from a saved copy)
| Seed | Change | Caught by |
| --- | --- | --- |
| S1 | mile factor 1609.344 → 1609.34 | `bun test`, 1 fail |
| S2 | foot factor 0.3048 → 0.305 | `bun test`, 1 fail |
| S3 | `(value * f) / t` → `(value * t) / f` | `bun test`, 1 fail |
| S4 | the unknown-unit throw deleted | `bun test`, 1 fail |
| S5 | `toFixed(5)` → `toFixed(2)` | gate G1 (prints 3.11); the tests pass |
| S6 | the not-a-number check deleted | survived: prints NaN, exit 0 |

## Delete list
- none

## Checklist
The pre-review checklist (the review skill's references/checklist.md) found nothing beyond the finding above.
