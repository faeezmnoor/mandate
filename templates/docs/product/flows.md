<!-- layer: knowledge · status: living (changes with navigation, same PR) · verified: YYYY-MM-DD -->
# Flows — <project>

Mermaid only. One diagram per flow, an id per diagram (F-01…), one sentence of reading under each. Slice specs cite ids. Limits: 25 nodes, 8 participants, 12 states.

## Core job 1: <name>

### F-01 · <Navigation: screens and actions>
```mermaid
flowchart LR
  Home --> |tap item| Detail
  Detail --> |play| Player
```
`<One sentence: what this shows.>`

### F-02 · <Boundary flow, e.g. sign-in>
```mermaid
sequenceDiagram
  participant U as User
  participant App
  participant Auth as Auth service
  U->>App: tap sign in
  App->>Auth: start session
  Auth-->>App: token
```
`<One sentence.>`

### F-03 · <Object lifecycle>
```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Published
  Published --> Archived
```
`<One sentence.>`
