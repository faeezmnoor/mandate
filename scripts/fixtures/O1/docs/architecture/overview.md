<!-- layer: knowledge · status: living (changes with boundaries, same PR) · verified: 2026-10-06 · budget: 300 lines -->
# Architecture — <project>

## What it is
<One paragraph; link docs/product/brief.md.>

## System context (C4 level 1)
```mermaid
flowchart LR
  U[User] --> S[<System>]
  S --> A[Auth provider]
  S --> P[Payments]
```
- <External system>: <what crosses the boundary>.

## Containers (C4 level 2)
```mermaid
flowchart TB
  subgraph Web[Web app]
    UI[UI]
  end
  subgraph API[API]
    R[Routes]
  end
  DB[(Database)]
  UI -->|HTTPS/JSON| R --> DB
```
| Container | Technology | Code | Deployed by |
| --- | --- | --- | --- |

## Key runtime flows
### First request (F-01)
```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Web app
  B->>W: GET /
  W-->>B: HTML
```

## Data
<Where data lives, ownership, retention. Diagram: docs/architecture/schema.md (generated).>

## Cross-cutting
- Auth and roles: …  · Configuration and secrets handling (never values): …  · Errors and logging: …  · Observability: …  · Jobs: …  · Flags: …

## Environments and deploy path
| Environment | URL | Promoted by | Runbook |
| --- | --- | --- | --- |

## Constraints and debts
- <debt> (issue id; accepted by decision 00NN)

## Code map
See docs/architecture/code-map.md (generated).

## Now
- shipping the thing
