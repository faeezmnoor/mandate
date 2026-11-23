<!-- layer: knowledge · status: living (changes with boundaries, same PR) · verified: 2026-11-22 · budget: 300 lines -->
# Architecture — unitconv

## What it is
A command-line length converter; see docs/product/brief.md.

## System context (C4 level 1)
```mermaid
flowchart LR
  U[Person at a terminal] --> C[unitconv]
```
- No external system: the converter reads its arguments and prints one number.

## Containers (C4 level 2)
```mermaid
flowchart TB
  CLI[src/cli.ts] --> F[src/convert.ts]
```
| Container | Technology | Code | Deployed by |
| --- | --- | --- | --- |
| Command line | TypeScript on Bun | src/ | not deployed |

## Key runtime flows
None beyond the call above.

## Data
None stored.

## Cross-cutting
- Errors: an unknown unit or a value that is not a number prints one line to standard error and exits 1.

## Environments and deploy path
| Environment | URL | Promoted by | Runbook |
| --- | --- | --- | --- |
| local only | none | none | none |

## Constraints and debts
- none

## Code map
Not generated at the standard profile.
