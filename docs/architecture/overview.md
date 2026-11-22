<!-- layer: knowledge · status: living (changes with boundaries, same PR) · verified: 2026-11-22 · budget: 300 lines -->
# Architecture — mandate

## What it is
Mandate is a written standard (FOUNDATIONS.md and STANDARD.md) and the Claude Code plugin that carries it into every repository that adopts it: shared roles, skills, hooks, a lint called the standard check, a gate runner, a scaffold and templates. Who it is for: docs/product/brief.md. This page shows how the pieces relate; each diagram is followed by the same content in words.

## System context (C4 level 1)
How the plugin, the copied check and a repository's CI relate.

```mermaid
flowchart LR
  subgraph M[Mandate repository]
    PL[agents, skills, hooks, scripts]
    D[dist/standard-check.mjs]
    T[templates/]
  end
  subgraph R[Adopting repository]
    V[.standard/standard-check.mjs]
    F[AGENTS.md, STATE.md, docs/]
    CI[CI job standard-check]
  end
  CC[Claude Code on the user's machine] -->|plugin install, user scope| PL
  PL -->|hooks and roles run in each session| R
  D -->|scaffold copies| V
  T -->|scaffold copies| F
  CI -->|runs on every pull request| V
```

The user installs the plugin once, at user scope, from this repository as a marketplace; its hooks and roles then act in every session the user starts. The scaffold copies the templates into a new repository and copies the bundled lint, dist/standard-check.mjs, into the repository's `.standard/` folder with its version. The repository's CI job, named `standard-check`, runs that copy with full git history; it needs no secret and no access to this repository. The copy must stay within one minor version of the version the repository declares (rule S9), so an adopter re-copies it when the standard moves by copying dist/standard-check.mjs and dist/VERSION from a clone of this repository into its `.standard/` folder (running the scaffold again keeps the existing copy).

## Containers (C4 level 2)
| Container | Technology | Code | Deployed by |
| --- | --- | --- | --- |
| Roles | Markdown agent files with frontmatter | agents/ | the plugin install |
| Skills | Agent Skills folders (SKILL.md plus references/) | skills/ | the plugin install |
| Hooks | bash with jq, wired in hooks/hooks.json | scripts/hooks/ | the plugin install |
| Standard check | TypeScript on Bun; 52 rules, each with at least one fixture. scripts/fixtures/ holds 194 fixture folders: 123 on which a rule must fail, 16 on which it must warn, 45 that must pass, and 10 inputs for the generators' and check-disposition's tests | scripts/standard-check.ts, scripts/lib/, scripts/fixtures/ | bundled to dist/, copied by each repository |
| Gate runner | TypeScript on Bun | scripts/gate-check.ts | run from a clone of this repository |
| Generators | TypeScript on Bun | scripts/gen-*.ts | run from a clone of this repository |
| Scaffold and templates | TypeScript on Bun; Markdown and YAML | scripts/scaffold.ts, templates/ | run from a clone of this repository |

## Key runtime flows
### Who talks to whom
```mermaid
sequenceDiagram
  participant O as Owner
  participant C as Orchestrator
  participant P as Planner
  participant B as Builder
  participant R as Reviewer
  participant X as Pre-flight reviewer
  participant K as Bookkeeper
  O->>C: request
  C->>O: restated goal and definition of done
  O->>C: confirms or corrects
  C->>P: brief.md with its Tier line
  P-->>C: spec, plan, tasks, gates.md, open questions
  C->>B: brief.md and a branch
  B-->>C: report of at most 300 words
  C->>R: the diff, the brief, one lane
  R-->>C: findings and one VERDICT line
  C->>X: before an irreversible action
  X-->>C: PROCEED or STOP
  C->>K: CLOSE after the merge
  K-->>C: STATE.md rewritten
  C->>O: report and any owner item
```
The owner speaks only to the orchestrator, the main session. The orchestrator restates each request and waits for the owner's confirmation, then dispatches each subagent in a fresh context with the task brief and a model tier. The dispatch guard refuses a dispatch that lacks either, with one exception: a read-only dispatch whose first line is `Brief: none (read-only)` needs only the tier, provided it is for a read-only role (search, reviewer, pre-flight reviewer or QA) and names no builder, designer or debugger. The planner returns the slice's planning files, the builder its commits and a report, each reviewer its findings for one lane and a verdict, the pre-flight reviewer its go-ahead or refusal before anything irreversible, and the bookkeeper the rewritten STATE.md. Four roles are not drawn: the designer acts at design for screens, QA at Verify at the full tier, the debugger on a failure, and search on lookups. No subagent addresses the owner; anything only the owner can decide goes to docs/OWNER-QUEUE.md as a decision record.

### The life of a unit of work
```mermaid
stateDiagram-v2
  [*] --> Intake
  Intake --> Plan: owner confirms the goal
  Plan --> Build: questions ruled, gates.md committed
  Build --> Review: verification command exits 0
  Plan --> Plan: council and owner gate when large
  Review --> Build: BLOCK, fix round (two at most)
  Review --> Verify: APPROVE (full tier)
  Review --> Ship: APPROVE (other tiers)
  Verify --> Ship: behaviour checked
  Ship --> Close: merged after CI passed on the exact head
  Close --> [*]: STATE.md verified
```
A unit of work moves from intake to plan when the owner confirms the restated goal, to build when every open question is ruled and the gate ledger is committed, to review when the verification command exits 0, and on an APPROVE verdict to verify (the full tier, where QA checks the running behaviour) or straight to ship; a BLOCK returns it to build for a combined fix round (at most two). A large or hard-to-reverse plan goes to a council and then to the owner before build. The orchestrator merges only after CI has passed on the exact head commit of the pull request; the unit then closes, and ends when STATE.md names the merge commit. Each gate's evidence has one named writer:

| Gate | Evidence | Written by |
| --- | --- | --- |
| Owner confirmation | the reply on the brief's Goal line | the orchestrator, quoting the owner |
| Open questions | the Ruling column of the brief | the orchestrator, or the owner for direction and money |
| Gate ledger | each EVIDENCE cell: commit, time, exit code | scripts/gate-check.ts |
| Review | the `VERDICT:` line in docs/records/reviews/ | a reviewer that did not build |
| Pre-flight | `CHALLENGER: PROCEED` before an irreversible action | the pre-flight reviewer (agent file agents/challenger.md) |
| Merge | required checks passed on the exact head | CI |
| Close | the verified line in STATE.md; 0 FAIL | the bookkeeper; the standard check |

## Data
Mandate stores no data; its documents fall into three layers, and the layer decides when an agent reads a file (STANDARD.md §2).

```mermaid
flowchart LR
  S([New session]) --> RF[Read-first chain, 600 lines at most: AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the current brief]
  RF -->|a brief cites path and line range| KN[KNOWLEDGE: rules, decisions, overview, lessons]
  RF -.->|only when a brief cites it| RE[RECORDS: closed slices, reviews, evidence, archive]
  TR([A skill's trigger phrase]) --> SK[That skill's body]
```
Every session starts by reading the read-first chain, which the standard check limits to 600 lines and 6,000 words; STATE.md is part of it. KNOWLEDGE files are read only at the path and line range a brief cites. RECORDS are append-only history and are opened only when a brief cites one. A skill's body loads when its description matches the request.

## Cross-cutting
- Failure behaviour: every hook fails closed under an 8-second inner timeout and prints one line naming the rule it applied (scripts/hooks/README.md).
- Configuration: a repository declares its tier, flags, version and visibility on one line of docs/README.md, and its project facts in docs/workflow.md.
- Secrets: no script reads or needs one. The hygiene rules fail a committed file that holds a home path or a secret-shaped value of a listed format, and a phone number in one of two forms: one national mobile format (01 followed by eight or nine digits, with an optional hyphen or space after the first three digits and before the last four) and the international E.164 form (+ followed by ten to fifteen digits, without spaces). International numbers written with spaces, and every other national format, are not detected. In a public repository they also fail an e-mail address and a name declared under owner-names in docs/workflow.md (no name is checked when that list is empty). A deny-listed term fails only when the check runs with `--deny-list <file>`, which the CI template does not pass.

## Environments and deploy path
| Environment | URL | Promoted by | Runbook |
| --- | --- | --- | --- |
| A user's Claude Code | none | `claude plugin install` from the marketplace | README.md, Install |
| An adopting repository's CI | none | the copied `.standard/` bundle | docs/quick-start.md |

## Constraints and debts
- The scripts are Bun and TypeScript with no dependency beyond Bun, one small entry script per tool with helpers in scripts/lib/ (decision 0001), each script and test file at most 300 lines (AGENTS.md section 6; scripts/size.test.ts enforces it). No Mermaid parser is pinned in this repository; the lint's Planning group, which would parse diagrams, is not built (docs/roadmap.md).
- Built: the hook scripts and gate-check; the Structure, Budgets, Entry file, State, One home, Technical, Hygiene and Disposition groups and Agents and skills A1 to A3; the generators gen-schema, gen-code-map, gen-decision-index, gen-roster and gen-changelog; scripts/fleet-check.ts. Not yet built: docs/roadmap.md, Later.

## Code map
None is generated at the standard tier; scripts/README-lint.md maps each lint rule to its code and fixtures.
