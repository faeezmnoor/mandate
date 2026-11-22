<!-- layer: knowledge · status: living (while open) · verified: 2026-11-22 · budget: 200 lines -->
# 001 · add-length-units — plan

## What was looked up
- Existing code: none; src/ does not exist yet (`git ls-files src` prints nothing). Nothing changed.
- Prior decisions: 0001 (Bun, no dependencies) rules out a units library; the four factors are written as constants.
- External source: the international yard of 0.9144 m fixes the mile (1,760 yd) and the foot (1/3 yd). This changed the approach: the factors are exact decimals, so the tests can assert 1 mi = 1609.344 m exactly instead of within a tolerance.

## Approach
One table of metres per unit in src/convert.ts; `convert(value, from, to)` multiplies by the source factor and divides by the target factor, and throws on an unknown unit. src/cli.ts parses three arguments, calls `convert`, prints the result to five decimal places with trailing zeros removed, and turns a thrown error into one line on standard error and exit code 1.

## Files to change
| Path | Lines | Change |
| --- | --- | --- |
| src/convert.ts | new | the factor table and `convert` |
| src/convert.test.ts | new | exact factors, round trips, unknown unit |
| src/cli.ts | new | argument parsing and output |
| README.md | "Use it", "How it works" | the command and one sentence |
| docs/architecture/overview.md | all | replace the template with the two-file design |

## Data changes
none

## Risks and pre-mortem
- Floating-point error makes a round trip miss by more than 1e-9 → the test states the tolerance; the factors are exact decimals.
- The command prints `3.1068559611866697` → the gate compares the printed text, not the function's value.

## Review lanes needed
- correctness

## Gate ledger skeleton
G1 printed value · G2 tests · G3 unknown unit · G4 seeded wrong factor · G5 full verification · G6 review verdict (gates.md).
