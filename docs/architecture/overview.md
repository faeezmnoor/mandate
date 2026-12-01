<!-- layer: knowledge · status: living (changes with boundaries, same PR) · verified: 2026-11-23 · budget: 300 lines -->
# Architecture — mandate

## What it is
This page shows how the parts of Mandate relate; [README.md](../../README.md) says what Mandate is: a plugin for Claude Code that gives every project built with AI coding agents the same structure. The rules are FOUNDATIONS.md and HARNESS.md; the Claude Code plugin carries them into every repository that adopts Mandate: shared roles, skills, hooks, a lint called mandate-check, a gate runner, a scaffold and templates. docs/product/brief.md says who it is for.

## System context (C4 level 1)
How the plugin, the copied check and a repository's CI relate.

```mermaid
flowchart LR
  subgraph M[Mandate repository]
    PL[agents, skills, hooks, scripts]
    D["dist/: mandate-check.mjs, gate-check.mjs, RULES.md, VERSION"]
    T[templates/]
  end
  subgraph R[Adopting repository]
    V[".mandate/: the same four files"]
    F[AGENTS.md, STATE.md, docs/]
    CI[CI job mandate-check]
  end
  CC[Claude Code on the owner's machine] -->|plugin install, user scope| PL
  PL -->|hooks and roles run in each session| R
  D -->|scaffold copies| V
  T -->|scaffold copies| F
  CI -->|runs on every pull request| V
```

The owner installs the plugin once, at user scope, from this repository as a marketplace; its hooks and roles then act in every session the owner starts. The scaffold copies the templates into a new repository and copies the four files of dist/ into the repository's `.mandate/` folder, all of one version: the bundled lint, dist/mandate-check.mjs; the bundled gate runner, dist/gate-check.mjs; the rules page, dist/RULES.md, which states Mandate's rules in one page for an agent without the plugin; and VERSION. The repository's CI job, named `mandate-check`, runs that copy with full git history; it needs no secret and no access to this repository. The copy must stay within one minor version of the version the repository declares (rule S9), so an adopter re-copies it when Mandate moves by copying all four files of dist/ (mandate-check.mjs, gate-check.mjs, RULES.md and VERSION) together from a clone of this repository into its `.mandate/` folder, because rule S9 fails a rules page or gate script of another version than the bundle (running the scaffold again keeps the existing copies).

docs/quick-start.md section 6 names the three copies of Mandate a project meets, the plugin, a clone and `.mandate/`, and moves a project to a new release; fleet-check shows the declared and copied versions across repositories.

## Containers (C4 level 2)
| Container | Technology | Code | Deployed by |
| --- | --- | --- | --- |
| Roles | Markdown agent files with frontmatter | agents/ | the plugin install |
| Skills | Agent Skills folders (SKILL.md plus references/) | skills/ | the plugin install |
| Hooks | bash with jq, wired in hooks/hooks.json | scripts/hooks/ | the plugin install |
| mandate-check | TypeScript on Bun; 54 rules, each with at least one fixture. scripts/fixtures/ holds 222 fixture folders: 136 on which a rule must fail, 29 on which it must warn, 47 that must pass, and 10 inputs for the generators' and check-disposition's tests | scripts/mandate-check.ts, scripts/lib/, scripts/fixtures/ | bundled to dist/, copied by each repository |
| Gate runner | TypeScript on Bun | scripts/gate-check.ts | bundled to dist/gate-check.mjs and copied by each repository, or run from a clone of this repository |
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
  participant X as Challenger
  participant K as Bookkeeper
  O->>C: request
  C->>O: restated goal and definition of done
  O->>C: confirms or corrects
  C->>P: brief.md with its Tier line
  P-->>C: spec, plan, tasks, gates.md, open questions
  C->>B: brief.md and a branch
  B-->>C: report of at most 300 words
  C->>R: the diff, the brief, one review lane
  R-->>C: findings and one VERDICT line
  C->>X: before an irreversible action
  X-->>C: PROCEED or STOP
  C->>K: CLOSE after the merge
  K-->>C: STATE.md rewritten
  C->>O: report and any owner item
```
The owner speaks only to the orchestrator, the Claude Code session that plans and dispatches (Claude Code's documentation calls it the main conversation). The orchestrator restates each request and waits for the owner's confirmation, then dispatches each subagent in a fresh context with the brief and a model tier. The dispatch guard refuses a dispatch that lacks either; HARNESS.md §10, "Shared hooks" and "Read-only dispatches", says which dispatches it lets through. The planner returns the slice's planning files, the builder its commits and a report, each reviewer its findings for one review lane and a verdict, the challenger its go-ahead or refusal before anything irreversible, and the bookkeeper the rewritten STATE.md. Four roles are not drawn: the designer acts at design for screens, QA at Verify at the full profile, the debugger on a failure, and search on lookups. No subagent addresses the owner; anything only the owner can decide goes to docs/OWNER-QUEUE.md as a decision brief, a proposed decision record.

### The life of a slice
```mermaid
stateDiagram-v2
  [*] --> Intake
  Intake --> Plan: owner confirms the goal
  Plan --> Build: questions ruled, gates.md committed
  Build --> Review: full verification command exits 0
  Plan --> Plan: council and owner gate when large
  Review --> Build: BLOCK, fix round (two at most)
  Review --> Verify: APPROVE (full profile)
  Review --> Ship: APPROVE (other profiles)
  Verify --> Ship: behaviour checked
  Ship --> Close: merged after CI passed on the exact head
  Close --> [*]: STATE.md verified
```
A slice moves from intake to plan when the owner confirms the restated goal, to build when every open question is ruled and the gate ledger is committed, to review when the full verification command exits 0, and on an APPROVE verdict to verify (the full profile, where QA checks the running behaviour) or straight to ship; a BLOCK returns it to build for a combined fix round (at most two). A large or hard-to-reverse plan goes to a council and then to the owner before build. At every profile a release waits at ship until the owner approves it and the challenger returns PROCEED. The orchestrator merges only after CI has passed on the exact head commit of the pull request; the slice then closes, and ends when STATE.md names the merge commit. Each gate's evidence has one named writer:

| Gate | Evidence | Written by |
| --- | --- | --- |
| Owner confirmation | the reply on the brief's Goal line | the orchestrator, quoting the owner |
| Open questions | the Ruling column of the brief | the orchestrator, or the owner for direction and money |
| Gate ledger | each stamp in the EVIDENCE column: commit, time, exit code | scripts/gate-check.ts |
| Review | the `VERDICT:` line in docs/records/reviews/ | a reviewer that did not build |
| Pre-flight | `CHALLENGER: PROCEED` before an irreversible action | the challenger (agents/challenger.md); copied into notes.md by the orchestrator |
| Release approval | the owner's reply in notes.md "Pre-flight and owner gates" | the orchestrator, quoting the owner |
| Merge | required checks passed on the exact head | CI |
| Close | the verified line in STATE.md; 0 FAIL | the bookkeeper; mandate-check |

## Data
Mandate stores no data; its documents fall into three layers, and the layer decides when an agent reads a file (HARNESS.md §1).

```mermaid
flowchart LR
  S([New session]) --> RF[Read-first chain, 600 lines at most: AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the current brief]
  RF -->|a brief cites path and line range| KN[KNOWLEDGE: rules, decisions, overview, lessons]
  RF -.->|only when a brief cites it| RE[RECORDS: closed slices, reviews, evidence, archive]
  TR([A skill's trigger phrase]) --> SK[That skill's body]
```
Every session starts by reading the read-first chain, which mandate-check limits to 600 lines and 6,000 words; STATE.md is part of it. KNOWLEDGE files are read only at the path and line range a brief cites. RECORDS are append-only history and are opened only when a brief cites one. A skill's body loads when its description matches the request.

## Cross-cutting
- Failure behaviour: the three hooks that refuse fail closed under an 8-second inner timeout and print one line naming the rule they applied; the version notice refuses nothing and always exits 0 (scripts/hooks/README.md).
- Configuration: a repository declares its profile, flags, version and visibility on one line of docs/README.md, and its project facts in docs/workflow.md.
- Secrets: no script reads or needs one. What the hygiene rules of mandate-check report in a committed file, and what they miss, is in SECURITY.md, "What the hooks protect against", and in scripts/README-lint.md.

### Guides, guards and sensors
The three classes of control, and the two kinds each can be, are defined in the glossary, FOUNDATIONS.md §2, in its rows Guide, Guard, Sensor, Computational and Inferential.

```mermaid
flowchart LR
  subgraph G["Guides: steer before the agent acts"]
    G0[FOUNDATIONS.md and HARNESS.md]
    G1[AGENTS.md and CLAUDE.md]
    G2[brief.md]
    G3[role files, agents/]
    G4[skill files, skills/]
    G5[templates the scaffold writes]
    G6[scaffold, computational]
  end
  subgraph GD["Guards, computational: refuse the action as it is attempted"]
    D1[block-dangerous-git]
    D2[dispatch guard]
    D3[permission rules in settings: deny and ask]
    D4[Stop hook]
  end
  A([Agent at work])
  subgraph SC["Computational sensors: decided by code"]
    S2[mandate-check]
    S3[gates, stamped by gate-check]
  end
  subgraph SI["Inferential sensors: a model's judgement"]
    S4[reviews, one review lane each]
    S5[the challenger's pre-flight check]
    S6[QA at Verify; the harness audits]
  end
  G --> A
  A -->|each tool call, or a finished response| GD
  A --> SC
  A --> SI
```
In words: the guides, which are the rule documents, AGENTS.md and CLAUDE.md, the brief, the role and skill files and the templates, steer the agent before it acts, and the scaffold is the one computational guide among them. The four guards refuse a tool call or a finished response as it is attempted. mandate-check and the gates are computational sensors; the reviews, the pre-flight check, QA's runtime checks and the harness audits are inferential ones, and the audits inspect the harness itself rather than the work.

## Environments and deploy path
| Environment | URL | Promoted by | Runbook |
| --- | --- | --- | --- |
| An owner's Claude Code | none | `claude plugin install` from the marketplace | README.md, Install and first use |
| An adopting repository's CI | none | the copied `.mandate/` bundle | docs/quick-start.md |

## Constraints and debts
- The scripts are Bun and TypeScript with no dependency beyond Bun, one small entry script per tool with helpers in scripts/lib/ (decision 0001), each script and test file at most 300 lines (AGENTS.md section 6; scripts/size.test.ts enforces it). No Mermaid parser is pinned in this repository; the lint's Planning group, which would parse diagrams, is not built (docs/roadmap.md).
- Built: the hook scripts and gate-check; the Structure, Budgets, Entry file, State, Single source of truth, Technical, Hygiene and Disposition groups and Agents and skills A1 to A4; the generators gen-schema, gen-code-map, gen-decision-index, gen-roster and gen-changelog; scripts/fleet-check.ts. Not yet built: docs/roadmap.md, Later.

## Code map
None is generated at the standard profile; scripts/README-lint.md maps each lint rule to its code and fixtures.
