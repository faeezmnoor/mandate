<!-- layer: knowledge · status: living · verified: 2026-11-24 -->
# The anatomy of a Mandate project

This page shows what a project that uses Mandate is made of: its kinds of document, its files at each size, who writes and who reads each one, and who decides what.

Words this page uses:

- **Slice**: one change, merged in one pull request, with its own folder while it is open.
- **Brief**: the file that tells an agent a slice's goal and which files and lines to read.
- **Lint** (mandate-check): the script that checks a project's files against Mandate's rules on every pull request, each rule with a short id such as S1.
- **Profile**: a project's size: minimal, standard or full.
- **Owner**: the person who decides the product's direction and money.
- **Orchestrator**: the main Claude Code session, which plans the work and hands each job to a role.
- **Role**: one of Mandate's agents, each with a file that says what it reads and does; a session starts it fresh for one job.
- **Planner**: the role that plans a slice.
- **Builder**: the role that builds a slice.
- **Reviewer**: the role that reviews work it did not build.
- **Challenger**: the role that checks before anything that cannot be undone.
- **Designer**: the role that designs the screens.
- **Bookkeeper**: the role that keeps STATE.md and the records.
- **Skill**: a written procedure an agent loads when it needs it.
- **Plugin**: the package that installs Mandate's roles, skills, hooks and scripts in Claude Code.
- **Council**: agents that argue a significant decision before it is made, one of them arguing against.

The glossary in [FOUNDATIONS.md §2](../FOUNDATIONS.md#2-terms) defines each of these words in full.

[README.md](../README.md) says what Mandate is, and [HARNESS.md](../HARNESS.md) holds the rules and every budget this page mentions.

## Three kinds of document

Every document in a project belongs to one of three layers, and its header says which. The layer decides how often the document changes and whether an agent reads it.

| Layer | What it holds | How often it changes | Who reads it |
| --- | --- | --- | --- |
| State | What is done, next and blocked, the owner's open items, the order of work: STATE.md, docs/OWNER-QUEUE.md, docs/roadmap.md, docs/inbox.md | Every session that finishes a piece of work | Every session, first: STATE.md is where the next session starts |
| Knowledge | The rules, the product documents, the design, the architecture, the decision records, the lessons | Only on a decision, a lesson or a reviewed change | An agent reads only what its role file or its brief cites, by path and, where given, line range |
| Records | Closed slices, reviews, evidence, measurements, and superseded files in docs/_archive/ | Added to, never rewritten | Nobody by default; a brief may cite a line range |

The lint fails a document whose declared layer does not match its folder (rule S4). Which layer an agent reads, and how much of it, is an instructed rule, one agents are told to follow and no script checks: the role files and briefs say it, and only a review notices when an agent reads more ([HARNESS.md §1](../HARNESS.md#1-layers)).

## The files at each profile

A project carries the files of its profile, and two flags add more: `UI: yes` for a product with screens, `DB: yes` for a product with a database. The profile and the flags are declared on the first lines of docs/README.md (at the minimal profile, in the header of AGENTS.md), and the profile changes only by a decision record, a file in docs/decisions/ that records one decision and its reasons. The lint fails when a file the profile and flags require is missing (rule S1); a missing LICENSE only gives a warning, because the lint cannot tell whether a project is public. The budgets and the full list are in [HARNESS.md §2](../HARNESS.md#2-canonical-file-map); this table groups them.

| Profile or flag | What it adds |
| --- | --- |
| Minimal | README.md (with one paragraph on the product), AGENTS.md, CLAUDE.md, STATE.md, and LICENSE in a public project |
| Standard | CHANGELOG.md; docs/README.md, the map of where each fact lives; docs/OWNER-QUEUE.md; docs/roadmap.md; docs/workflow.md, the project's own declarations; docs/inbox.md; docs/lessons.md; docs/product/brief.md; docs/architecture/overview.md; docs/decisions/; docs/slices/; docs/records/; docs/_archive/; .claude/ |
| Full | docs/architecture/code-map.md (generated); docs/runbooks/ (kept from the standard profile when there are operations to run; required at full) |
| `UI: yes` | DESIGN.md and docs/design/words.md from the standard profile (DESIGN.md optional at minimal); docs/product/flows.md and the rest of docs/design/ at the full profile |
| `DB: yes` | docs/architecture/schema.md (generated) from the standard profile |

Files at the root are named in upper case (AGENTS.md, STATE.md) and files under docs/ in lower case. A project keeps none of the files the structure replaced, such as HANDOVER.md, AGENT_TEAM.md or a root GATES.md: the lint fails on each (rule S2), and the list is in [HARNESS.md §2](../HARNESS.md#2-canonical-file-map), "Retired paths".

```mermaid
flowchart TB
  R(["Every session reads these first, in order"])
  subgraph MIN["Minimal: every project"]
    AG["AGENTS.md: how to work here"]
    CL["CLAUDE.md: loads AGENTS.md, then lines only Claude Code reads"]
    ST["STATE.md: done, next, blocked"]
    RM["README.md: what the product is"]
  end
  subgraph STD["Standard adds"]
    DR["docs/README.md: where each fact lives"]
    BR["docs/slices: one folder per slice; the current brief"]
    OQ["docs/OWNER-QUEUE.md and the decision records"]
    PD["Product brief, architecture overview, workflow, lessons, roadmap"]
    RC["docs/records and docs/_archive"]
  end
  subgraph FUL["Full adds"]
    CM["Code map and runbooks"]
  end
  subgraph FLG["Flags add"]
    UI["With screens: DESIGN.md and words.md; at full, flows and the rest of docs/design"]
    DB["With a database: schema.md"]
  end
  R --> AG --> CL --> ST --> DR --> BR
  MIN ~~~ STD ~~~ FUL ~~~ FLG
```

In words: every project has the four minimal files, and LICENSE as well when it is public; the standard profile adds the map, the slice folders, the owner's page, the decision records, the product documents and the records; the full profile adds the code map and runbooks; the two flags add the design files and the schema. Every session reads, in order, AGENTS.md, CLAUDE.md, STATE.md, docs/README.md and the brief of the current slice, with any rule file that loads in every session, and nothing else unless the brief cites it. At the minimal profile the chain ends at STATE.md, because there is no docs/README.md and no slice folder.

## The read-first chain and the files around it

The read-first chain is AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the current slice's brief and any rule file in `.claude/rules/` that has no `paths:` filter. Together they hold at most 600 lines (rule B5), so that every session can start from them at small cost. The lint also warns on a line in them over 600 characters and on a chain over 6,000 words (rules B8, B9); [HARNESS.md §11](../HARNESS.md#11-hygiene-and-enforcement), "mandate-check", says when these warnings become failures.

- **AGENTS.md** has eight numbered sections in a fixed order (what this is, stack and commands, read first, boundaries, where facts live, working rules, how work is done here, repository map), each with a line budget ([HARNESS.md §5](../HARNESS.md#5-the-entry-file)). The lint fails when a section is missing, out of order or, where required, empty (rules E1, E2).
- **CLAUDE.md** starts with `@AGENTS.md`, which makes Claude Code load AGENTS.md, and then holds the few lines only Claude Code understands, such as which skill to use for what. The lint checks the first line and the length (rules E4, B1).
- **Rule files** in `.claude/rules/` hold behaviour rules for Claude Code. A file with a `paths:` filter loads only when a matching file is read; the unscoped ones load in every session, and the lint limits their total length (rule B4).
- **The user's own instruction file**, outside every project, holds only the owner's communication preferences and the pointer lines that send a session to Mandate. A rule that applies to every project lives in Mandate's rules, not there ([HARNESS.md §5](../HARNESS.md#5-the-entry-file), "Rules for every repository").
- **A nested AGENTS.md** exists only in a package of a monorepo (one repository that holds several packages) that has its own commands, holds only that package's commands and boundaries, and never repeats the root file; the lint checks where it is and how long (rule E5).

## STATE.md and the other state files

STATE.md opens with a verified line, which names the date, the commit it was checked against and how it was checked. Its sections follow in a fixed order: Now, Next, Blocked, Direction in force, Owner items, and Measurements. Measurements holds the figures of the last seven slices and the result of the last cold-start test, in which a fresh agent with no memory of earlier work is given only the read-first chain and must say what is done, next and blocked. Each section has a line budget, which the lint checks (rule B3, [HARNESS.md §6](../HARNESS.md#6-state-and-handover)). When a budget pushes detail out, the bookkeeper moves that detail word for word to `docs/records/state-detail-yyyy-mm.md` and leaves every current fact in STATE.md.

The bookkeeper rewrites STATE.md at the close of every slice, after the merge, through a pull request of its own for the records, and at any halt. The lint fails when the verified line is missing, unreadable, or older than the limits HARNESS.md §6 sets (rules ST1 to ST3).

docs/OWNER-QUEUE.md is the one page that addresses the owner: open items only, most urgent first, each linked to its decision brief, a one-page proposed decision record (rules ST4 and ST5). docs/roadmap.md lists Now, Next and Later by id and is the only place where the order of work is written. docs/inbox.md collects feedback and proposed lessons, and the bookkeeper empties it at every close.

## The documents a product team keeps

From the standard profile up, a project keeps the documents a product team with a product manager, a designer and engineers would keep. The "Written by" and "Read by" columns name the roles whose files, or HARNESS.md, say so; a document a role file does not list reaches an agent only through a brief that cites it.

| Document | What it is for | Written by | Read by |
| --- | --- | --- | --- |
| docs/product/brief.md | Who the product is for, the job it does and its promise, what it will not do, how success is measured. It is not a feature list, and it changes only by a decision record whose id is written beside the changed line. A minimal project keeps one paragraph in README.md instead. | changed only through a decision record; no role is assigned to write it | planner |
| docs/product/flows.md | How people move through the product, as Mermaid diagrams (diagrams written as text), each with an id (F-NN) that slice specs cite. It changes in the same pull request as the navigation it describes. | builder, when navigation changes | planner and designer, the sections cited when a job is handed to them |
| DESIGN.md | The design tokens (colours, type, spacing) in its frontmatter, the block of settings at the top of the file, and the design direction below them. A token changes only by decision. The viewports (screen widths) a design is judged at are declared once, in its Layout section. | designer | designer; reviewer, when it reviews the design |
| docs/design/ | ux-writing.md (voice, tone and conventions for interface text), words.md (every piece of interface text, locked there before a component shows it), components.md and, for a public product, brand.md. | designer; builder for components and strings | designer; reviewer, when it reviews the words; planner copies approved wording from words.md |
| docs/architecture/overview.md | The system at the first two levels of the C4 model, a common way to draw software at four levels of detail: its context and its containers (the parts that run separately). Also the key runtime flows, and where the code lives. The slice that changes a container or a boundary updates it, and it is read through every quarter. | the slice that changes the system | planner, the sections cited when a job is handed to it |
| docs/architecture/schema.md and code-map.md | Generated: the schema from the project's migrations or schema files, the code map from the repository and its history. The lint fails one whose header does not name its source and commit, and warns when the project's migrations or schema files have changed since that commit (rule K4). | builder, when data changes; bookkeeper, at close | search, the role that looks things up, starts from the code map |
| docs/decisions/ | One decision per file, with its context, options and outcome, in the MADR format, a common template for decision records; a decision brief is a proposed record. | orchestrator; the owner rules | where a brief cites one; the planner never reopens one |
| docs/runbooks/ | One operation per file: when to use it, preconditions with their check commands, steps with expected output, verification, rollback, and the last run. The lint checks the six sections (rule K5). | no role is assigned to write it | challenger, before an irreversible action |
| docs/lessons.md | Each failure that changed a rule: what happened, its cost, the rule, and where the rule now lives. | bookkeeper, from docs/inbox.md | challenger; debugger, the role that finds the cause of a failure |

A project keeps no technical requirements document, because each of its parts already has a place: the stack and commands in AGENTS.md, the reasons for the stack in the first decision record, the system's shape in the overview, the data in schema.md, technical rules in AGENTS.md's working rules, the design of each feature in its slice plan, and operations in runbooks.

Every screen meets accessibility minimums that no project's DESIGN.md can replace ([HARNESS.md §9](../HARNESS.md#9-design-documents), "Accessibility minimums"). Design evidence, the rendered screenshots at the declared viewports, goes to `docs/records/design/<id>/`. Both are instructed rules: no script checks a screen.

## Who reads what

| Reader | Starts from | Then reads | What the files do not give them |
| --- | --- | --- | --- |
| A person evaluating Mandate | Mandate's README.md | docs/quick-start.md, the worked example in docs/example/, this page and [claude-code-and-models.md](claude-code-and-models.md); FOUNDATIONS.md, HARNESS.md, SECURITY.md and CREDITS.md by link | — |
| The owner | the project's docs/OWNER-QUEUE.md | the decision brief each item links to; STATE.md; the brief of a slice whose goal they confirm | No single page lists the owner's duties; they are spread over README.md and HARNESS.md |
| An agent in a project with the plugin | CLAUDE.md, which loads AGENTS.md | STATE.md, docs/README.md, the current brief; a skill's body when the skill is used; the reading list of its role | HARNESS.md, which the project's files and the lint's messages cite by section, is not in the project |
| An agent in a project without the plugin | AGENTS.md | the same project files, and `.mandate/RULES.md`, Mandate's rules in one page, which AGENTS.md section 7 points to | The full text of HARNESS.md and FOUNDATIONS.md, which the page cites by section, and the skills' procedures, which it condenses; [claude-code-and-models.md](claude-code-and-models.md#working-on-a-project-without-the-plugin-today) lists what the files give |
| An agent working on Mandate itself | Mandate's AGENTS.md | STATE.md, docs/README.md, and a brief kept outside the repository (decision 0005) or an issue (CONTRIBUTING.md); scripts/README-lint.md for the lint | — |

Each role reads only its own list before it starts, which its file in Mandate's [agents/](../agents/) folder gives near the top. These lists are instructed rules: no hook, a script Claude Code runs at a set point that can refuse an action, limits what a role's agent opens.

## The header every document carries

Every file under docs/ opens with one comment line, `<!-- layer: … · status: … · verified: YYYY-MM-DD -->`, and a root file carries the same fields in its first comment. The lint fails a header that is malformed, or missing from a file under docs/, AGENTS.md or STATE.md (rule S3, and rule H3 for records and archived files). The status says how the document is kept:

- **living**: kept current, and its verified date renewed whenever someone checks it against the project;
- **frozen**: changed only by a decision, such as an accepted decision record or FOUNDATIONS.md;
- **record**: written once and kept as it is;
- **archived**: superseded and moved to docs/_archive/.

HARNESS.md §11, "Headers and staleness", sets how long a living knowledge file may go without being verified before it is to be flagged, first as a warning and later as a failure. No script checks those ages today: the lint reads the header's form and not its date, except in STATE.md, whose verified date it checks (rules ST1 to ST3), and in a generated file, whose recorded commit it compares with later changes to the project's migrations or schema files, or to the source docs/workflow.md declares for it (rule K4). Likewise no script yet refuses a change to a frozen file.

docs/workflow.md declares what is specific to the project; a comment beside each line in the project's docs/workflow.md says what it holds.

## What is generated

A generated file is never edited by hand; its generator rewrites it. In a project these are schema.md and code-map.md (Mandate's generators, run from Mandate's scripts/ folder); the decision index (the list of decision records) and the table of each role with its AI model and its model tier (the class of model it runs on: strongest, mid or small) in docs/README.md; and CHANGELOG.md, one entry per merged slice, written from the pull request. The lint fails when the decision index does not match docs/decisions/ (rule K3).

## Where closed work goes

A slice lives in `docs/slices/<id>-<slug>/` while it is open: its brief, spec, plan, tasks, notes and gate ledger, the list of the slice's pass-or-fail checks, whose results only the gate-check script records. At the close the bookkeeper sets the brief's line to `Status: CLOSED`, moves the folder to docs/records/slices/ and sets each file's header to `layer: records · status: record`. Review verdicts, a council's verdict and evidence go to notes.md or docs/records/, never into the spec or the plan; the lint fails a verdict found there (rule O3).

A larger piece of work is an epic: one note, `docs/slices/<epic-id>-<slug>/epic.md`, with its goal, what must be true for it to be done (its exit bar) and its child slices, each an ordinary slice folder. A project keeps no plan.md outside its slice folders, because the roadmap is the only place where the order of work is written ([HARNESS.md §7](../HARNESS.md#7-planning-documents), "Epics").

A superseded file is moved to `docs/_archive/<yyyy-mm>/` with a line in docs/_archive/index.md, never deleted; the lint fails an archived file missing from the index (rule H7). The monthly move of old slices and stale files is done by the bookkeeper by hand: the script that would do it is not built (docs/roadmap.md).

## Which decisions go to whom

```mermaid
flowchart TD
  Q(["A choice comes up"]) --> S{"A significant decision? Several slices, a technology or supplier, hard to undo, or one the owner will rule on"}
  S -->|yes| C["A council: independent advisors, one that argues against, a chair who recommends"]
  S -->|no| O
  C --> O{"About direction or money, or at an owner gate: a large plan, a design, a release?"}
  O -->|yes, or unclear| B["A decision brief: a proposed decision record, listed in docs/OWNER-QUEUE.md"]
  B --> W["The owner rules; the record is marked ruled by owner"]
  O -->|no| R["The orchestrator decides"]
  R --> N["The reason and how to reverse it, in the slice's notes.md or a decision record; reported to the owner afterwards"]
```

In words: a significant decision, one that spans several slices, picks a technology or supplier, is hard to undo or will go to the owner, is first argued by a council: several agents reason separately, one argues against, and a chair writes the recommendation. A question about direction or money, or a point where work stops for the owner's approval, goes to the owner as a decision brief listed in docs/OWNER-QUEUE.md, and so does a question whose kind is unclear; the owner's ruling turns the brief into an accepted or rejected decision record. Every other decision is the orchestrator's, which records the reason and how to reverse it and reports it afterwards. The owner's rulings are kept as decision records, and no agent or audit rewrites them.

The routing is an instructed rule, in the deliver skill, the procedure that runs a slice from request to close, and the council skill (tenets T1 and T2, [FOUNDATIONS.md §6](../FOUNDATIONS.md#6-tenets-in-priority-order)). The lint checks only the paperwork around it: it fails an owner-queue item without a link to its decision record (rule ST5), and a decision record left proposed for more than 30 days without saying what it waits on (rule K2).
