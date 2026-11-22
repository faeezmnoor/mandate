<!-- layer: knowledge · status: living (changes only by decision) · verified: 2026-11-22 · budget: 200 lines -->
# Product brief — unitconv

## Who it is for
A reader of Mandate who wants to see one unit of work carried through the standard's stages in a repository small enough to read in full. Not for anyone who needs a unit converter.

## The job and the promise
The job: show what each file of a standard-tier repository holds after one real change. The promise: every file is the one the scaffold wrote, filled in, and every gate record was stamped by the gate-check script.

## How it earns its keep
It is an example inside Mandate's repository and is not maintained as a tool. It works when the standard check reports 0 FAIL on it.

## Non-goals
- Units other than length — the example needs one change, not a product.

## Constraints
- No dependencies beyond Bun.

## Success measures
| Measure | Now | Target |
| --- | --- | --- |
| Standard check on this folder | 0 FAIL | 0 FAIL |

## Bets in force
- none

## Glossary
- Unit: one of m, km, mi, ft, written in lower case on the command line.
