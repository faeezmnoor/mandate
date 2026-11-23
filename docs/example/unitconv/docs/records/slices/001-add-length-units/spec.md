<!-- layer: knowledge · status: living (while open) · verified: 2026-11-23 · budget: 300 lines -->
# 001 · add-length-units — spec

## Goal
Convert a length between metres, kilometres, miles and feet from the command line. Refuse anything else with a one-line reason.

## User stories (each independently testable)
- S1: As a person at a terminal, I type a value and two units, so that I read the converted value without opening a browser.
- S2: As the same person, I mistype a unit, so that I am told which units exist instead of reading a wrong number.

## Acceptance criteria
| Id | Criterion | Proven by (command or check) |
| --- | --- | --- |
| AC-1 | `bun src/cli.ts 5 km mi` prints `3.10686` | gates.md G1 |
| AC-2 | every ordered pair of the four units round-trips within 1e-9, and 1 mi is 1609.344 m | `bun test` (gates.md G2) |
| AC-3 | an unknown unit exits 1 with "unknown unit: <name> (use m, km, mi or ft)" | gates.md G3 |
| AC-4 | the tests fail when a conversion factor is wrong | gates.md G4 (seeded defect) |

## Edge cases
- `bun src/cli.ts abc km mi` → "not a number: abc", exit 1
- fewer than three arguments → a usage line, exit 1
- same unit on both sides → the value unchanged

## Assumptions
- International mile 1,609.344 m and foot 0.3048 m (verified: both follow from the international yard of 0.9144 m)
- Five decimal places suffice for display (inferred; ruled Q1)

## Flows cited
- none (no user interface)

## Measurable outcome
AC-1 to AC-4 pass at the final commit.

## Out of scope
- other quantities; unit aliases; locale-specific number formats
