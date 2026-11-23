<!-- layer: knowledge · status: living (changes with boundaries, same PR) · verified: 2026-11-23 · budget: 300 lines -->
# Architecture — mandate

## What it is
This page shows how the parts of Mandate relate; [README.md](../../README.md) says what Mandate is. The rules are FOUNDATIONS.md and HARNESS.md; the Claude Code plugin carries them into every repository that adopts Mandate: shared roles, skills, hooks, a lint called mandate-check, a gate runner, a scaffold and templates. docs/product/brief.md says who it is for.

## System context (C4 level 1)
How the plugin, the copied check and a repository's CI relate.

```mermaid
flowchart LR
  subgraph M[Mandate repository]
    PL[agents, skills, hooks, scripts]
    D[dist/mandate-check.mjs]
    T[templates/]
  end
  subgraph R[Adopting repository]
    V[.mandate/mandate-check.mjs]
    F[AGENTS.md, STATE.md, docs/]
    CI[CI job mandate-check]
  end
  CC[Claude Code on the owner's machine] -->|plugin install, user scope| PL
  PL -->|hooks and roles run in each session| R
  D -->|scaffold copies| V
  T -->|scaffold copies| F
  CI -->|runs on every pull request| V
```

The owner installs the plugin once, at user scope, from this repository as a marketplace; its hooks and roles then act in every session the owner starts. The scaffold copies the templates into a new repository and copies the bundled lint, dist/mandate-check.mjs, into the repository's `.mandate/` folder with its version. The repository's CI job, named `mandate-check`, runs that copy with full git history; it needs no secret and no access to this repository. The copy must stay within one minor version of the version the repository declares (rule S9), so an adopter re-copies it when Mandate moves by copying dist/mandate-check.mjs and dist/VERSION from a clone of this repository into its `.mandate/` folder (running the scaffold again keeps the existing copy).

## Containers (C4 level 2)
| Container | Technology | Code | Deployed by |
| --- | --- | --- | --- |
| Roles | Markdown agent files with frontmatter | agents/ | the plugin install |
| Skills | Agent Skills folders (SKILL.md plus references/) | skills/ | the plugin install |
| Hooks | bash with jq, wired in hooks/hooks.json | scripts/hooks/ | the plugin install |
| mandate-check | TypeScript on Bun; 52 rules, each with at least one fixture. scripts/fixtures/ holds 194 fixture folders: 123 on which a rule must fail, 16 on which it must warn, 45 that must pass, and 10 inputs for the generators' and check-disposition's tests | scripts/mandate-check.ts, scripts/lib/, scripts/fixtures/ | bundled to dist/, copied by each repository |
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
The owner speaks only to the orchestrator, the Claude Code session that plans and dispatches (Claude Code's documentation calls it the main conversation). The orchestrator restates each request and waits for the owner's confirmation, then dispatches each subagent in a fresh context with the brief and a model tier. The dispatch guard refuses a dispatch that lacks either, with one exception: a read-only dispatch whose first line is `Brief: none (read-only)` needs only the tier, provided it is for a read-only role (search, reviewer, challenger or QA) and names no builder, designer or debugger. The planner returns the slice's planning files, the builder its commits and a report, each reviewer its findings for one review lane and a verdict, the challenger its go-ahead or refusal before anything irreversible, and the bookkeeper the rewritten STATE.md. Four roles are not drawn: the designer acts at design for screens, QA at Verify at the full profile, the debugger on a failure, and search on lookups. No subagent addresses the owner; anything only the owner can decide goes to docs/OWNER-QUEUE.md as a decision brief, a proposed decision record.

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
A slice moves from intake to plan when the owner confirms the restated goal, to build when every open question is ruled and the gate ledger is committed, to review when the full verification command exits 0, and on an APPROVE verdict to verify (the full profile, where QA checks the running behaviour) or straight to ship; a BLOCK returns it to build for a combined fix round (at most two). A large or hard-to-reverse plan goes to a council and then to the owner before build. The orchestrator merges only after CI has passed on the exact head commit of the pull request; the slice then closes, and ends when STATE.md names the merge commit. Each gate's evidence has one named writer:

| Gate | Evidence | Written by |
| --- | --- | --- |
| Owner confirmation | the reply on the brief's Goal line | the orchestrator, quoting the owner |
| Open questions | the Ruling column of the brief | the orchestrator, or the owner for direction and money |
| Gate ledger | each stamp in the EVIDENCE column: commit, time, exit code | scripts/gate-check.ts |
| Review | the `VERDICT:` line in docs/records/reviews/ | a reviewer that did not build |
| Pre-flight | `CHALLENGER: PROCEED` before an irreversible action | the challenger (agent file agents/challenger.md) |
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
- Failure behaviour: every hook fails closed under an 8-second inner timeout and prints one line naming the rule it applied (scripts/hooks/README.md).
- Configuration: a repository declares its profile, flags, version and visibility on one line of docs/README.md, and its project facts in docs/workflow.md.
- Secrets: no script reads or needs one. The hygiene rules fail a committed file that holds a home path or a secret-shaped value of a listed format, and a phone number in one of two forms: one national mobile format (01 followed by eight or nine digits, with an optional hyphen or space after the first three digits and before the last four) and the international E.164 form (+ followed by ten to fifteen digits, without spaces). International numbers written with spaces, and every other national format, are not detected. They also fail an e-mail address in every repository, except in a pinned record of a declared-private repository, where it is a warning, and in a public repository a name declared under owner-names in docs/workflow.md (no name is checked when that list is empty). A deny-listed term fails only when the check runs with `--deny-list <file>`, which the CI template does not pass.

### Guides, guards and sensors
Mandate sorts its controls into three classes by what each acts on. A guide steers the agent before it acts. A guard refuses a single action at the moment the agent attempts it: a tool call, such as a Bash command or a subagent dispatch, or finishing its response. Every guard is computational. A sensor inspects what the agent has produced before the work moves on (to review, merge, release or close) and reports a verdict. A computational control is deterministic, decided by code (a script, a hook, the lint, or Claude Code's own permission check); an inferential control depends on a model's judgement (a model reading a guide, or a reviewer). The glossary, FOUNDATIONS.md §2, defines the three classes and credits the source of two of them, guide and sensor.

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
    D3[permission denies in settings]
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
The guides are the rule documents FOUNDATIONS.md and HARNESS.md, AGENTS.md with CLAUDE.md, the brief, the role files, the skill files and the templates the scaffold writes; each is read before the agent acts and works through a model's judgement, so they are inferential. The scaffold is a computational guide: code writes the files a new repository starts from. The guards are block-dangerous-git, a Claude Code hook that runs before each Bash command in a session; the dispatch guard, a Claude Code hook that runs before each subagent dispatch; the Stop hook, a Claude Code hook that runs each time the agent finishes responding; and the permission denies in a project's .claude/settings.json. Each acts on a tool call or on the agent's finished response, and each is computational: a script, or for the permission denies Claude Code's permission check, decides the refusal. The sensors inspect what the agent has produced before the work moves on. mandate-check and the gates are computational: code decides the verdict. The reviews, the challenger's pre-flight check, QA's runtime checks and the harness audits are inferential: a model's judgement decides the verdict. The harness audits inspect the harness itself rather than the work.

## Environments and deploy path
| Environment | URL | Promoted by | Runbook |
| --- | --- | --- | --- |
| An owner's Claude Code | none | `claude plugin install` from the marketplace | README.md, Install and first use |
| An adopting repository's CI | none | the copied `.mandate/` bundle | docs/quick-start.md |

## Constraints and debts
- The scripts are Bun and TypeScript with no dependency beyond Bun, one small entry script per tool with helpers in scripts/lib/ (decision 0001), each script and test file at most 300 lines (AGENTS.md section 6; scripts/size.test.ts enforces it). No Mermaid parser is pinned in this repository; the lint's Planning group, which would parse diagrams, is not built (docs/roadmap.md).
- Built: the hook scripts and gate-check; the Structure, Budgets, Entry file, State, Single source of truth, Technical, Hygiene and Disposition groups and Agents and skills A1 to A3; the generators gen-schema, gen-code-map, gen-decision-index, gen-roster and gen-changelog; scripts/fleet-check.ts. Not yet built: docs/roadmap.md, Later.

## Code map
None is generated at the standard profile; scripts/README-lint.md maps each lint rule to its code and fixtures.
