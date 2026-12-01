# The harness reference

This document is the harness reference, the operating rules of Mandate ([README.md](README.md) says what Mandate is). Its sections 1 to 12 state the rules, and FOUNDATIONS.md states the purpose, the terms (its §2), the goals G1 to G8 and the tenets T1 to T10 that the rules implement. The terms of FOUNDATIONS.md §2 apply. Every rule here is binding unless it says SHOULD or MAY, and it ends with the requirements it implements, as in (T6.1). The rules are written in the present tense, and a rule in the present tense binds as MUST does in FOUNDATIONS.md. The version is in VERSION, and the changes in each release are in CHANGELOG.md.

## 1. Layers

**Scope.** This section governs the three layers a document can belong to, and how each layer is written and read. (T6.2, T7.2)

**Layers.** Every document under docs/, and every root file except README.md and LICENSE, belongs to exactly one layer, which its header declares (section 11). (T6.2, T7.2)

| Layer | Holds | Changes | Written by | Read by default | Requirement |
|---|---|---|---|---|---|
| STATE | done, next, blocked, owner items, direction | every session, as part of done | orchestrator or bookkeeper | always: it is the handover | T6.1 |
| KNOWLEDGE | rules, brief, flows, architecture, decisions, design, lessons, how-to | on a decision or a lesson | a ruling or a reviewed change | only the cited section, by path and line range | T6.2, T7.2 |
| RECORDS | gate logs, evidence, reviews, closed slices, superseded files | append only | scripts and the agents that produced them | never; indexed, marked "records, not reading" | T7.2 |

**Single source of truth.** Each fact lives in one layer and one file, and other files cite it by path. (T6.2)

**Verification dates.** STATE.md states when, and against which commit, it was last verified. Each KNOWLEDGE file carries its verified date, section 11 sets the limits after which it counts as stale (instructed; no check applies them), and a stale file stays where it is until someone verifies, updates or archives it. (T6.1, T9.3)

## 2. Canonical file map

**Scope.** This section governs where each file lives, which profile requires it and how long it may grow. (T8.1, T7.1)

**File map.** File names and locations are fixed by the table below, which is the one statement of each file's layer, profile and budget; other sections refer to it. The Profile column gives the profile from which each file is required (M Minimal, S Standard, F Full) and, for some files, the flag that adds it. Root files are upper case and files under `docs/` lower case. A budget is a maximum line count that mandate-check enforces, and generated files follow section 8. (T6.2, T7.1, T8.1)

| Path | Layer | Profile | Budget | Holds | Requirement |
|---|---|---|---|---|---|
| README.md | — | M | — | public face: what the project is, for whom, and how to run it; never agent instructions or owner items | T8.1 |
| AGENTS.md | knowledge | M | 150 | what, stack, commands, boundaries, read-first chain, where facts live | T7.1, T8.1 |
| CLAUDE.md | knowledge | M | 20 | `@AGENTS.md` plus Claude-only lines | T7.1, T8.1 |
| STATE.md | state | M | 80 | now, next, blocked, last verified; owner items at Minimal | T6.1, T7.1 |
| LICENSE | — | M (public) | — | licence or deliberate all-rights-reserved | T8.1, T10.1 |
| CHANGELOG.md | records | S | — | dated entries per merged slice, newest first | T8.1 |
| DESIGN.md | knowledge | S and F when UI is yes (optional at Minimal) | 200 | tokens in frontmatter, rationale below (Google DESIGN.md format) | T3.3, T8.1 |
| docs/README.md | knowledge | S | 100 | the map; living, frozen and records files; Mandate version and profile | T6.2, T8.4 |
| docs/OWNER-QUEUE.md | state | S | 80 | the one owner page; an optional issue tracker mirrors it | T1.4, T6.2 |
| docs/roadmap.md | state | S | 30 | now, next, later | T6.2 |
| docs/workflow.md | knowledge | S | 120 | profile, enabled roles, specialists, full verification command, the core path, the owner's weekly time budget, project-specific stages and gates, the irreversible actions, the references file's path; declarations such as `pinned-records:` and `generated:` (section 11) | T4.1, T8.2 |
| docs/workflow-references.md | knowledge | S, optional | — | the references file docs/workflow.md names: the project's gate bars and the detail shared skills read | T8.2 |
| docs/workflow-models.md | knowledge | optional | — | the model for each tier and `models-verified:` (section 10) | T7.3 |
| docs/inbox.md | state | S | — | hook-captured feedback, drained at CLOSE | T9.1 |
| docs/lessons.md | knowledge | S | — | lessons register | T9.1 |
| docs/product/brief.md | knowledge | S | 200 | who, job, promise, non-goals, success measure | T1.5, T6.2 |
| docs/product/flows.md | knowledge | F when UI is yes | — | journeys, navigation, auth and payment flows in Mermaid | T3.3 |
| docs/architecture/overview.md | knowledge | S | 300 | C4 levels 1–2 in Mermaid, key flows, where code lives | T6.2 |
| docs/architecture/schema.md | knowledge, generated | S and F when DB is yes | — | entities and tables from the migrations | T6.2 |
| docs/architecture/code-map.md | knowledge, generated | F | — | modules, exports, busiest files | T6.2 |
| docs/decisions/NNNN-slug.md | knowledge | S (M optional) | 80 each | MADR with status; owner rulings marked "ruled by owner" | T1.5, T6.3 |
| docs/design/words.md | knowledge | F when UI is yes; S when UI is yes, warned while missing (lint S1) | — | the string register | T3.4 |
| docs/design/*.md, the others | knowledge | F when UI is yes | — | UX writing, components, brand | T3.4 |
| `docs/slices/<id>-<slug>/` | knowledge while open | S | section 7 | brief.md (the brief), spec.md, plan.md, tasks.md, notes.md, gates.md | T7.2 |
| `docs/slices/<epic-id>-<slug>/epic.md` | knowledge while open | S | 150 | the epic note: the goal, the exit bar, the child slices by id and the decisions it depends on (section 7) | T6.2, T7.2 |
| docs/runbooks/*.md | knowledge | S as needed | — | deploy, release, incident, recovery | T4.3 |
| docs/research/, content/, legal/, gtm/, strategy/ | knowledge, domain | optional | — | each file has a header; classified in docs/README.md; strategy/ holds the strategy documents behind the product brief | T8.1 |
| docs/records/ | records | S | — | evidence/, reviews/, closed slices, measurements.csv | T7.2 |
| docs/_archive/ | records | S | — | the superseded-files folder: moved, never deleted, never read | T7.2 |
| .claude/ | knowledge | S | section 10 | rules/, agents/ (specialists and overrides), skills/ | T8.2 |
| .claude/settings.json | — | M | — | the permission rules the scaffold writes from templates/.claude/settings.json, and the project's own hooks (section 10) | T4.1, T8.2 |
| `.mandate/` | — | M | — | four files copied together from the plugin's dist/ by the scaffold and never edited by hand: the mandate-check bundle, the gate-check script, the rules page RULES.md (section 10) and their VERSION (section 11) | T5.4, T8.4 |

**Read-first chain.** The read-first chain is AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the current slice's brief and any unscoped `.claude/rules/*.md`. Together they hold at most 600 lines. (T7.1, T7.2)

**Flags.** A project declares `UI: yes|no` and `DB: yes|no` on the declaration line of docs/README.md (Minimal: `ui:` and `db:` in the AGENTS.md header). The Profile column of the table above states which files each flag adds at each profile. (T8.1)

**Paths in committed files.** Briefs, gate ledgers and every other committed document use relative paths or the `$MANDATE_DIR` placeholder and never an absolute home path, because they may be committed to public repositories. (T4.5)

**Open formats.** Documents use AGENTS.md, Agent Skills, MADR decision records, Mermaid diagrams and the Google DESIGN.md format, and nothing else for those purposes. (T8.3)

**Retired paths.** A repository keeps none of these files, whose content has a home in the file map: HANDOVER.md, workflow-state.md, AGENT_TEAM.md, risky_areas.md and GATES.md, in any letter case, at the root or directly under docs/, and docs/backlog.md; a slice's own gates.md is not one of them. Rule S2 of mandate-check fails on each. (T6.2, T8.1)

## 3. Profiles

**Scope.** This section governs the three profiles and the files and stages each one carries. (T8.1)

**Profiles.** A repository carries the files and stages of its profile, the stages run in the order of FOUNDATIONS.md §4, and section 10 says how work runs at each profile. (T8.1)

| Profile | Required set | Typical repositories | Requirement |
|---|---|---|---|
| Minimal | the files section 2 marks M | small single-purpose tools, sites and scheduled jobs | T8.1 |
| Standard | the Minimal files and the files section 2 marks S, including those the UI and DB flags add | web services and marketing sites | T8.1 |
| Full | the Standard files and the files section 2 marks F, including those the UI and DB flags add | mobile or web apps with releases, design and data | T8.1 |

**Declaration.** A project declares its profile and the Mandate version it follows in docs/README.md (Minimal: AGENTS.md). A profile changes only by a decision record. (T8.1, T8.4)

## 4. Greenfield kickoff order

**Scope.** This section governs the order in which a new repository's files are created, and the scaffold that creates them. (T8.5)

**Order.** A new repository is created in the following order, and a Minimal repository stops after step 3. (T8.5)

1. README.md, one paragraph.
2. AGENTS.md and CLAUDE.md.
3. STATE.md.
4. docs/README.md and docs/workflow.md.
5. docs/product/brief.md.
6. docs/product/flows.md, where section 2 requires it.
7. docs/architecture/overview.md and docs/decisions/0001-stack.md.
8. DESIGN.md, where section 2 requires it.
9. docs/architecture/schema.md, after the first migration.
10. `docs/slices/001-<slug>/`.

**The scaffold.** The plugin skill `new-project` runs this order. It asks for five answers (profile, name, UI, DB and visibility) and calls `scripts/scaffold.ts`, which copies the profile's files from templates/, fills the placeholders, copies the four files of the plugin's dist/ into `.mandate/`, adds the CI job, writes decision 0001 accepted and ruled by the owner when the owner gave the stack (`--stack`) and otherwise proposed and waiting on that answer, writes slice 001's brief unfilled at `Status: INTAKE` for the first piece of work to fill, and runs mandate-check. (T8.5)

**Reaching the scaffold.** The pointer lines that templates/user-claude-md-snippet.md gives, which the owner places in the user's own instruction file (section 5), route a request to start a new project to the `new-project` skill. The dispatch guard, a shared hook (section 10), refuses agent dispatches other than read-only ones in a repository that has no brief, so a session that skipped the skill stops at its first dispatch. (T8.5, T7.2)

## 5. The entry file

**Scope.** This section governs AGENTS.md, CLAUDE.md and the rule files that an agent loads. (T7.1, T8.3)

**AGENTS.md.** AGENTS.md is the only file every agent reads on every start. It has eight numbered sections and a header line (AGENTS.md section 0), in a fixed order, within its budget in section 2. It holds concrete commands and paths, never aspirations. Every rule in it is one line, and its reasoning is linked in docs/lessons.md or a decision record and never copied. Nothing in AGENTS.md depends on a Claude-only feature such as slash commands, hooks or model names. (T6.1, T6.2, T7.1, T8.3)

| # | Section | Budget | Holds | Requirement |
|---|---|---|---|---|
| 0 | Header comment | 3 | Mandate version, profile, verified date | T8.4 |
| 1 | What this is | 5 | product, for whom, what is live | T6.1 |
| 2 | Stack and commands | 15 | runtime, package manager, install, dev, test, typecheck and build commands, the one full verification command | T5.4, T6.1 |
| 3 | Read first, in this order | 8 | STATE.md, docs/README.md (Standard and Full), the current brief; nothing else unless cited | T7.2 |
| 4 | Boundaries | 15 | never-do list; generated files not to edit; stay inside the brief | T4.1 |
| 5 | Where facts live | 10 | one line per fact type pointing at its home | T6.2 |
| 6 | Working rules | 25 | one-line rules that cost something, each linking to its lesson | T9.1 |
| 7 | How work is done here | 10 | profile; pointer to docs/workflow.md; pointer to `.mandate/RULES.md`; a pull request with green CI on that commit; done means the full verification command exits 0 and STATE.md is updated | T5.5 |
| 8 | Repo map | 15 | top-level folders, one line each | T6.1 |

**Required sections.** AGENTS.md sections 2, 3, 4 and 7 are required at every profile, and a Minimal repository may leave AGENTS.md sections 6 and 8 empty. (T8.1)

**CLAUDE.md.** CLAUDE.md holds `@AGENTS.md` on its first line and, within its budget in section 2, Claude-only lines after it, such as skill routing and notes on hooks. (T7.1, T8.3)

**Rule files.** `.claude/rules/<topic>.md` holds behaviour rules, such as report formats, briefing and interface rules. A project rule file keeps only lines specific to its project. (T6.2)

**Rules for every repository.** A rule that applies to every repository lives in Mandate's rules. The user's own instruction file holds only the owner's communication preferences and the pointer lines that tell every session to use Mandate (section 4), and no other rule lives there. (T6.2, T6.3)

**Loading rule files.** A rule file with a `paths:` filter loads only when a matching file is read. Unscoped rule files load at launch, count toward the 600-line read-first chain, and total at most 50 lines. (T7.1)

**What else stays out.** Procedures live in skills (`.claude/skills/<name>/SKILL.md`, Agent Skills format), which load on use. The list of roles a repository uses is the role list, a table that gen-roster generates in docs/README.md under the heading "Roster (generated)" (not the roster of section 10), state is in STATE.md and docs/OWNER-QUEUE.md, and the explanations of rules are in docs/lessons.md. (T6.2, T7.4)

**Nested AGENTS.md.** A nested AGENTS.md exists only in a monorepo package with its own commands, and it holds only AGENTS.md sections 2 and 4. It has at most 40 lines, the closest file to the working folder wins, and it never repeats the root file. (T6.2, T7.1)

**Other runtimes.** AGENTS.md is plain Markdown and stays well under 32 KiB, the most that Codex reads from its instruction files. A repository keeps none of that tool's own files, no `.codex/` folder and no `AGENTS.override.md`, so that none overrides AGENTS.md or holds settings of its own; lines and settings only Claude Code understands stay in CLAUDE.md and .claude/ (FOUNDATIONS.md §1), except in Mandate's own repository, which also holds the plugin's files (section 10). (T8.3)

## 6. State and handover

**Scope.** This section governs the files that carry state between sessions: STATE.md, the owner queue, the roadmap, the inbox and CHANGELOG.md. (T6.1, T6.2)

**STATE.md.** STATE.md (section 2) says what is done, what is next and what is blocked. (T6.1, T7.1)

**When STATE.md is written.** The bookkeeper rewrites STATE.md at the CLOSE of every slice, which follows the merge and lands through its own records pull request, and at any halt. The bookkeeping skill's CLOSE list gives the steps of the CLOSE in order. (T6.1)

**STATE.md sections.** STATE.md holds the sections in the table below, in that order and within those budgets. (T6.1, T7.1)

| Section | Budget (lines) | Holds | Requirement |
|---|---|---|---|
| Verified line | 1 | `verified: <date> at <commit> by <evidence>` | T6.1, T5.1 |
| Now | 15 | what is live, merged but not deployed, and built but not merged, each with a commit or date | T6.1 |
| Next | 10 | the next slices by id, each with what it waits on | T6.1 |
| Blocked | 10 | what is blocked, by what, and since when | T6.1 |
| Direction in force | 10 | one line per direction, each with its decision id | T1.5 |
| Owner items | 15 | at the Minimal profile, the items only the owner can act on; at other profiles, one line naming docs/OWNER-QUEUE.md with the number of open items and the most urgent one's id and title, or "none open in docs/OWNER-QUEUE.md" | T1.4, T6.2 |
| Measurements | 10 | builder tokens, reviewer tokens and fix rounds for each of the last seven slices; owner minutes this week; the last cold-start result | T3.5, T7.5 |

**Verified line.** The commit in the verified line is `git merge-base origin/<default> HEAD`, taken at the time of verification, because that commit survives a squash merge; it is never the branch head. Before the records pull request is pushed, `git merge-base --is-ancestor <commit> origin/<default>` must succeed. (T6.1, T5.1)

**Overflow.** When the budgets push detail out of STATE.md, the bookkeeper moves that detail word for word to `docs/records/state-detail-<yyyy-mm>.md`, created from templates/docs/records/state-detail.md on first need. The line left behind in STATE.md keeps every current fact and every restriction. (T6.1, T7.1)

**What STATE.md never holds.** STATE.md never holds history, rules, the file map, plans or lessons, because each of these has its own home in section 2. (T6.2)

**Freshness check.** Rule ST2 of mandate-check fails when the verified commit is more than 20 commits behind the default branch, and rule ST3 fails when the verified date is more than 14 days before the date of HEAD. (T6.1, T9.3)

**docs/OWNER-QUEUE.md.** docs/OWNER-QUEUE.md (section 2) is the only page that addresses the owner. It lists open items only, the most urgent first. (T1.4, T6.2)

**Owner items.** Each item in the owner queue has an id and a title, the reason only the owner can act, what it blocks, the exact action the owner takes, a relative link to its decision brief, and the date it was raised. A task that a tool can perform is not an owner item. (T1.2, T1.4)

**Decision briefs.** A decision brief is a decision record under docs/decisions/ with `status: proposed`, copied from docs/decisions/_brief.md. It holds the context, the options with the trade-offs of each, a recommendation, the council's recommendation and its strongest dissent (every question put to the owner has a council, FOUNDATIONS.md T2.3; section 10), the date its answer is needed by, and what happens if no answer comes. When the owner rules, the same record becomes accepted or rejected and is marked "ruled by owner". (T1.2, T1.5)

**No answer.** A decision brief declares `waits-on: the owner (OQ-NN)`, so rule K2 warns about its age and never fails it. Until the owner rules, the work it blocks waits; when its answer date passes, the orchestrator says so in its next report to the owner, and no agent decides in the owner's place. The answer date is the day the blocked work needs the answer. A record that waits on something other than the owner names that instead. (T1.2, T1.5)

**Public queues.** In a public repository the owner queue uses generic wording and carries no external or private links. (T4.5)

**Ruled items.** A ruled item leaves the owner queue on the day of the ruling, and its row is deleted rather than struck through. The queue holds no index of past rulings and no section of defaults. (T1.5, T6.2)

**docs/roadmap.md.** docs/roadmap.md (section 2) lists Now, Next and Later by id, one line each with what the item waits on, and one line of direction with its decision id. (T6.1, T6.2)

**docs/inbox.md.** docs/inbox.md (section 2) holds feedback that hooks capture. The bookkeeper drains it at every CLOSE, and it is empty afterwards. (T6.1, T9.1)

**CHANGELOG.md.** CHANGELOG.md (section 2) holds one entry per merged slice, generated from the pull request. (T6.2)

**No backlog file.** A repository keeps no backlog file. Parked work is an issue in the optional issue tracker or a Later line of the roadmap. (T6.2)

**Handover.** Handover, passing work from one session, agent or AI model to the next, is not a separate step: STATE.md is rewritten each time a slice closes, the next session, agent or AI model starts from the read-first chain (section 2), and a repository keeps no HANDOVER.md. (T6.1)

**Cold-start test.** The orchestrator runs the cold-start test of goal G1 with the cold-start skill, at adoption and then monthly. The cold-start test starts a fresh agent with no memory of earlier work and no earlier conversation, hands it the repository's read-first chain and no other file from the repository, and is run on two model tiers and recorded; the record of each run names the instruction files the agent says it held before reading anything (in Claude Code, for example, the user's own instruction file). On each tier the agent says what is live, what is next and what waits on the owner. A wrong answer is a defect in STATE.md or docs/README.md, and each tier's result is recorded in STATE.md §Measurements. (T6.1, T5.1, T9.3)

**Issue tracker.** An issue tracker is optional. When docs/workflow.md names one, the orchestrator creates the slice's issue at intake and its id is the slice id; the bookkeeper links it at INTAKE and writes to the tracker at CLOSE, one issue per slice and one issue per owner item, the latter assigned to the owner, so that the tracker mirrors the repository. (T6.2, T6.3)

**Conflicts with the tracker.** When the issue tracker and the repository disagree, the repository is correct, and the bookkeeper corrects the tracker in the same run. (T6.2)

**Copies kept elsewhere.** The repository is the only source of truth, and the bookkeeper writes to no other project-management tool. A copy of a document that the owner keeps elsewhere is marked as a copy. (T6.2, T6.3)

## 7. Planning documents

**Scope.** This section governs the planning documents: the product brief, the app flows, a slice's files and epics. (T2.1, T7.2)

**Product brief.** A Minimal repository keeps one paragraph in README.md instead of docs/product/brief.md (section 2), whose sections and budgets are: who it is for (20), the job and the promise (20), how it earns its keep (15), non-goals (20), constraints (20), success measures (15), bets in force with decision ids (20), and glossary (30). It changes only by a decision record, whose id is written beside the changed line, and it is not a feature list. (T1.5, T6.2)

**App flows.** docs/product/flows.md (section 2) holds Mermaid diagrams only: a `flowchart` for navigation, one per core job; a `sequenceDiagram` for each flow that crosses a service boundary, such as authentication, payment or upload; a `stateDiagram-v2` for each object lifecycle; and optionally a `journey`. Each diagram has a title, a one-sentence reading and an id (F-NN) that slice specs cite. The file changes in the same pull request as the navigation it describes, and a slice that changes navigation without changing flows.md fails review. (T3.3, T6.2)

**Slices.** A slice lives in `docs/slices/<id>-<slug>/` (section 2). Its `<id>` is the issue tracker's id when docs/workflow.md names a tracker, and otherwise a three-digit sequence number; its `<slug>` is a short hyphenated name, such as add-length-units. A slice has five files plus the gate ledger, and nothing else is read to build it. (T7.2, T2.1, T3.1)

**Planning order.** The planner completes brief.md after the section the orchestrator wrote at intake (section 10), with the brief at `Status: PLAN`, adding the open questions first, each with a recommended answer; it then writes spec.md, plan.md, tasks.md and gates.md. The orchestrator rules each open question before a builder starts, and sends a question about direction or money to the owner as a decision brief. A builder may add gates before it writes code and never removes or weakens one. (T2.2, T1.2, T5.3)

| File | Budget | Holds | Requirement |
|---|---|---|---|
| spec.md | 300 | goal; user stories, each independently testable; acceptance criteria AC-n with the check that proves each; edge cases; assumptions tagged verified or inferred; flows cited by id; measurable outcome; out of scope | T2.1 |
| plan.md | 200 | what was looked up (existing code, prior decisions, external sources) and what it changed in the approach; technical approach; files to change with line ranges; data changes; risks and pre-mortem; review lanes; gate ledger skeleton | T3.1 |
| tasks.md | 150 | tasks T001… in order, exact paths, parallel markers, a checkbox each, the AC each serves | T7.2 |
| brief.md | 200 | the brief: the orchestrator's intake section (the tier with its reason, the restated goal, assumptions, in and out of scope, definition of done), the open questions table (each question's id, the question, its options, the recommended answer, what it blocks and the ruling), stop conditions, rules copied in with their source, approved wording, files with line ranges, carry-overs, decisions already made | T2.1, T7.2 |
| notes.md | — | orchestrator decisions with reason and how to reverse; builder decisions tagged verified or inferred; review verdict lines; pre-flight and owner gate lines; dispatch costs; what was not checked | T1.3, T5.1 |
| gates.md | — | the slice's gate ledger, written before code | T5.4 |

**Lifecycle.** At CLOSE, after STATE.md and the roadmap are updated, the bookkeeper sets the brief's line to `Status: CLOSED` and moves the slice folder to docs/records/slices/ and sets the header of each file in it to `layer: records · status: record`, changing nothing else; rule S4 warns on a record whose layer is not records. Reviews, council passes and evidence go to notes.md or docs/records/, never into spec.md or plan.md. (T7.2, T6.2)

**Epics.** A project has no plan.md of its own, and the roadmap (section 6) is the only place where order is written. An epic is one note, `docs/slices/<epic-id>-<slug>/epic.md` (section 2): the goal, the exit bar, the child slices by id with one line each, and the decisions it depends on. Its children are ordinary slice folders named `<epic-id>.<n>-<slug>`, and the note moves to the records with its last child. (T6.2, T7.2)

**Visualisation.** Diagrams are Mermaid only, with no image files. The product brief has none, and the roadmap has none except a `gantt` for a dated commitment. A slice spec draws a flowchart only when navigation changes, and a slice plan cites a sequence or ER fragment from docs/architecture/ instead of redrawing it. A diagram has at most 25 nodes, 8 participants or 12 states. (T8.3, T6.2)

## 8. Technical documents

**Scope.** This section governs the technical documents: the architecture overview, the generated documents, decision records and runbooks. (T6.2, T1.5)

**Architecture overview.** The sections and budgets of docs/architecture/overview.md (section 2) are: what it is (10); the system context, C4 level 1, as a Mermaid `flowchart` with one sentence per external system (30); the containers, C4 level 2, as a `flowchart` with subgraphs plus a table of container, technology, code location and deploy target (50); two to five key runtime flows as `sequenceDiagram`s citing F-ids (60); the data, in words, linking schema.md (20); cross-cutting concerns: authentication and roles, configuration and secrets handling, errors and logging, observability, jobs and flags (50); environments and the deploy path (30); constraints and debts, each with its issue id and the decision that accepted it (30); and a link to the code map (5). (T6.2, T8.1)

**Overview diagrams and upkeep.** The overview draws no C4 level 3; a slice plan draws one when it needs it. Its diagrams are plain flowcharts in C4 vocabulary rather than Mermaid's C4 syntax. The slice that changes a container or a boundary updates the overview, which is also read through quarterly. The 120-day limit of section 11 is instructed; no check applies it. (T6.2, T9.3)

**Generated documents.** Generated documents live in docs/architecture/. Each header names the source and the commit (`generated: <source> @ <commit>`), and rule K4 of mandate-check fails a generated document whose header does not. (T6.2)
- **schema.md** is generated from the real schema: a Mermaid `erDiagram` per group of at most 12 tables, one table per entity (columns, types, nullability, keys), and the row-level-security policies and roles. Its generator, gen-schema, reads Drizzle schema files (those drizzle.config names, else any db/schema.ts) and the SQL migrations under supabase/migrations/; it stops with exit code 2 when the only schema it finds is prisma/schema.prisma, whose adapter is not built. It is stale when a migration or schema file was committed after its header's commit, and rule K4 then warns. The Supabase adapter reads tables, columns, row-level security and policies (including `drop policy`) inside `do $$ ... $$` blocks and literal `execute '...'` strings, and lists an `execute format(...)` built from variables as "Dynamic policy, read the migration". (T6.2)
- **code-map.md** is generated from the repository and git: per top-level folder, its modules, exports and lines, the ten busiest files in 90 days, and the container each folder belongs to. Rule K4 warns about it on the same condition as schema.md, a migration or schema file committed after its header's commit, and no check counts the commits since it was generated. (T6.2, T7.2)

**Generators.** The generators live in the plugin (`scripts/gen-schema.ts`, with one adapter per stack, and `scripts/gen-code-map.ts`) and are not copied into projects. The bookkeeper runs them from the plugin's folder at CLOSE (`bun ${CLAUDE_PLUGIN_ROOT}/scripts/gen-schema.ts <project>`; Claude Code fills in the folder in a plugin skill), and a slice that changes data regenerates schema.md in its own pull request. (T6.2, T8.4)

**Generator input.** In a git repository the generators read tracked files only (`git ls-files`), so a gitignored file never changes the output and `--check` gives the same answer on a dirty and a clean checkout; outside git they walk the folder. (T6.2)

**Decision records.** A decision record is docs/decisions/NNNN-slug.md in the MADR 4 minimal format (section 2), with one decision per file. Its frontmatter holds the status (proposed, accepted, rejected, deprecated or superseded), the date and the decision-makers, and optionally who was consulted, what it supersedes and what supersedes it. (T1.5, T8.3)

**Owner rulings.** An owner ruling carries `decision-makers: the owner (ruled by owner)`, naming roles and never people; section 6 covers its decision brief and its owner-queue row. (T1.5, T1.2)

**Decision content.** The title of a decision record is the decision as a sentence. The body holds the context and problem statement, the options considered, the decision outcome and the consequences, and names the requirements of FOUNDATIONS.md that the decision serves. A decision that changes the product brief, the overview or DESIGN.md writes its id beside the changed line. (T1.3, T6.3)

**Decision numbering.** Decision numbers are sequential and never reused, and a withdrawn draft stays as rejected. A superseding decision never edits the text of the one it replaces. Rule K2 of mandate-check flags a decision that has been proposed for more than 30 days, and the decision index in docs/README.md is generated. (T1.5, T6.3)

**Runbooks.** A runbook, `docs/runbooks/<operation>.md` (section 2), covers one operation. Its sections are: when to use it and when not to; the preconditions, each with its check command and expected output; numbered steps, each one command block followed by the exact expected output; the full verification command and its output; the rollback, or the word **irreversible** with what to do instead; and the last run (date, who, outcome). Rule K5 of mandate-check fails a runbook that lacks one of these six sections; the 180-day limit on the last run (section 11) is instructed; no check applies it. (T4.3, T6.3)

**Runbook limits.** A script replaces a runbook that it performs end to end. A runbook holds no secret value, only the place where a secret lives. (T4.5, T6.2)

**No technical requirements document.** A repository keeps no technical requirements document, because each of its parts has a home: the stack and commands in AGENTS.md section 2, the reasons for the stack in docs/decisions/0001-stack.md, the system shape and interfaces in the overview, the schema and authorisation model in schema.md, technical rules in AGENTS.md section 6 linking docs/lessons.md, the design of each feature in its slice plan, and operations in runbooks. (T6.2)

## 9. Design documents

**Scope.** This section governs DESIGN.md, the documents under docs/design/ and the evidence a design is judged on. (T3.3, T3.4)

**DESIGN.md.** DESIGN.md (section 2) follows the Google DESIGN.md format. Its YAML frontmatter holds the tokens (`colors` with semantic roles, `typography` scales, `spacing`, `rounded`, `shadows`, `motion`, `components`). Its prose follows in the format's order: Overview (the direction, the single impression the product should leave, and what it must never look like), Colors (WCAG AA pairs), Typography, Layout (the grid and the viewports the design is judged at), Elevation and depth, Shapes, Components (names and tokens, with details in docs/design/components.md), Do's and don'ts (each with its decision id), and then iconography, imagery, motion and accessibility. (T3.3, T8.3)

**Default quality bar.** The design-process skill applies a default taste bar of colour, typography, imagery and finish, such as no pure black or pure white surfaces and licensed typefaces loaded in place of the system default. A repository's DESIGN.md may replace a check of this bar, or depart from a habit below, only by a decision ruled by the owner and recorded in its Do's and don'ts. (T3.3, T1.5)

**Machine-made habits.** A design shows none of the habits that mark a screen as made by a machine: gradient-blob hero images, rows of three icons with identical copy, emoji used as icons, and copy shaped like a placeholder. DESIGN.md's Do's and don'ts list them as don'ts, citing this section in place of a decision id, and the design-process skill checks each on the rendered screens. (T3.3)

**Accessibility minimums.** Every screen meets the accessibility minimums: WCAG AA contrast, touch targets of at least 44 points, visible focus, a label on every control, respect for reduced motion, and text that resizes. They are mandatory, and no decision in a repository's DESIGN.md replaces them. (T3.3)

**Format fallback.** The DESIGN.md format is pre-release, so the frontmatter stays valid YAML that Style Dictionary can export if Google's tooling (`npx @google/design.md lint` and its Tailwind and DTCG export) stops working. (T8.3)

**One token source.** The code's token files are generated from DESIGN.md's frontmatter. A migration first mirrors the existing code tokens into the frontmatter and checks that both are equal, and only then switches to generation. (T3.3, T6.2)

**Token changes.** A token changes only by decision, with the decision id written beside the value. (T1.5)

**docs/design/.** docs/design/ (section 2) holds the following files. (T3.4, T6.2)
- **ux-writing.md** (150 lines) holds the voice and tone, the project's standing rules for every string (the template holds one example), the patterns for empty, loading, error and success states, the conventions for capitalisation, numbers, dates and currency in the product's market, the rules for each language when the product ships in more than one, and the banned words. (T3.4)
- **words.md** is the register of interface strings: every user-facing string with an id, its wording in each language, and its screen or component. A string is locked here before a component shows it. Concepts and banned terms stay in the product brief's glossary. (T3.4, T6.2)
- **components.md** holds one entry per component (purpose, states, tokens used, do and don't, code link), and every component in DESIGN.md's frontmatter has an entry. (T3.3, T6.2)
- **brand.md**, kept by any project with a public face, holds the name, the use of the logo, the visual voice of marketing, the public-communication rules in force with their decision ids, and the rule for public claims. Marketing copy itself is content: it lives in the site or the store listing, with its brief and fact check in docs/content/ or the slice. (T3.4, T6.2)

**The design-process skill.** The design-process skill is kept once in the plugin and loaded before any visual work in any project. It holds the gated process (direction, tokens, rendered mock-up, owner gate, build, and review by an agent that did not build), the rules of this section as checks, and the Before/After/Why verdict form ending in APPROVE or BLOCK. (T3.3, T8.2)

**Evidence rules.** Only rendered screenshots at the declared viewports, in every state, count as design evidence, and a screenshot counts only after a cleared-cache restart of the bundler, because a test suite cannot see a screen. (T3.3, T5.1)

**Project design rules.** A project's own design skill shrinks to a pointer to the shared skill plus the project's own rules. The tokens, brand.md, words.md and the glossary are never shared between projects. (T6.2, T8.2)

**Two repositories of one product.** Two repositories of one product keep identical tokens by copy, each copy marked with its source commit, until a shared-token mechanism is decided by a decision record. A check that compares the copies is not yet built. (T6.2)

**Where design evidence goes.** Mock-ups and screenshots go to `docs/records/design/<id>/`, the slice's id alone. Review findings go to docs/records/reviews/, with the verdict line in the slice's notes.md. Owner design rulings go to decision records, with the rule copied into DESIGN.md's Do's and don'ts, and design lessons go to docs/lessons.md. Viewports are declared once, in DESIGN.md's Layout section. (T3.3, T5.1, T6.3)

## 10. Agents and skills

**Scope.** This section governs the shared roles and skills, how work runs at each profile, model tiers, reports, and how the plugin is delivered. (T8.2, T7.3)

### Roles

**Shared roles.** Nine roles are defined once in the plugin, and the table below lists them. Each dispatch of a role starts a fresh context for one job and returns the role's fixed report. No role leads the others: the orchestrator is the Claude Code session that plans and dispatches (Claude Code's documentation calls it the main conversation), running the deliver skill. (T8.2, T7.4)

| Role | Default tier | Does | Never | Requirement |
|---|---|---|---|---|
| planner | A | completes brief.md with its open questions, then writes spec.md, plan.md, tasks.md and gates.md for one slice | writes code | T2.1, T7.3 |
| builder | B (A when the brief says so) | builds one slice test-first on one branch, one commit per green step, and runs the review skill's pre-review checklist | reviews its own work; edits files outside the brief; pushes, deploys or merges | T5.2, T7.3 |
| reviewer | never weaker than the builder | reviews one review lane per dispatch (correctness; security and privacy; performance and accessibility; design; words), seeds defects, lists code to delete, writes one verdict line | fixes | T5.2, T5.3 |
| challenger | A | runs the pre-flight check before an irreversible action: verifies the state with quoted commands, diffs the scope, searches the lessons; returns PROCEED or STOP | proceeds without quoted command output | T4.2 |
| qa | B | runs runtime checks against the acceptance criteria and owns VERIFY | treats tests as proof of a screen | T5.1 |
| designer | B | produces tokens, mock-ups and components under DESIGN.md and the design-process skill, with evidence at the declared viewports | reviews its own design | T3.3 |
| debugger | B (A on data or money paths) | finds the root cause first, reading the error tracker first, and ships a minimal fix with a regression test | patches symptoms | T9.1 |
| bookkeeper | C | runs INTAKE and CLOSE: STATE.md, docs/OWNER-QUEUE.md, docs/roadmap.md, CHANGELOG.md, the optional issue tracker, the generators, mandate-check and the inbox drain | judges content | T6.1 |
| search | C | makes read-only lookups and returns paths and line ranges | edits | T7.4 |

**Shared agents.** A shared agent file contains no project name, no path outside the file map, and no viewport, command or vocabulary of a project. It reads these from AGENTS.md sections 2 and 4, docs/workflow.md, DESIGN.md and the brief. (T8.2, T10.1)

**Overrides.** A project override is a local agent in the project's .claude/agents/, at most 40 lines long, that states what differs from the shared role and why. (T8.2)

**Rule A1.** Rule A1 of mandate-check fails, at the Standard and Full profiles, a local agent or skill over 40 lines whose name matches a shared one after removing at most one prefix ending in a hyphen, unless docs/workflow.md lists it under `local-overrides:` or, for an agent, under `specialists:`. A shared role's own name declared under `specialists:` also fails rule A1, because a shared role cannot be declared a specialist. The detail is in scripts/README-lint.md. (T8.2)

**Specialists.** A specialist is a local agent that carries a job specific to its repository and is not a shared role, for example a fact-checker on a marketing site. A repository keeps a specialist only when the job cannot be a rule, a skill or an overview section, and declares it under `specialists:` in docs/workflow.md. A specialist has the shape of a role and at most 80 lines, and rule A2 warns above that. A Minimal repository keeps at most two specialists, both of the reviewer kind. Rule A4 warns, at the Standard and Full profiles, on a local agent that is neither declared under `specialists:` nor an override of a shared role, and on a name under `specialists:` that has no file in .claude/agents/. (T8.2)

### Skills

**Shared skills.** The shared skills use the Agent Skills format with strict-YAML frontmatter. Each description says what the skill does and when to use it, with its trigger phrases, and holds at most one "Not for" clause, which names a situation and never another tool. A description stays under 600 characters. A skill's body is at most 150 lines with the rest in references/, and rule A3 warns about a project skill whose body is longer. (T8.2, T7.4)

**The fourteen shared skills.** The shared skills are deliver, bookkeeping, gates, review, design-process, council, build-wave, fix-pass, cold-start, improve, new-project, audit-instructions, audit-skills and audit-memory. A project enables only the skills its profile and work types use. The lint, mandate-check, runs as a script; a skill for it is not yet built. (T8.2, T7.4)

**Project skills.** A project skill stays local only for the project's own platform or pipeline. A duplicate of a shared skill is deleted rather than kept under another name. A project adds its own rules to a shared skill through a references file at the path docs/workflow.md names, which the shared skill reads. (T8.2, T6.2)

**Precedence.** FOUNDATIONS.md and this file state the rules, and skill and agent files state the procedures that carry them out. When two texts disagree, the order is FOUNDATIONS.md, then this file, then a project's `.mandate/RULES.md`, then the project's AGENTS.md and docs/workflow.md, then a skill, then an agent file. The orchestrator fixes the disagreement in the same slice, and the harness audit lists any disagreement it finds. (T6.2, T9.2)

**The rules page.** scripts/RULES.md states the rules of this file in one page, for an agent in a project that holds neither this file nor FOUNDATIONS.md: each rule once, ending with the section and bold rule name it summarises, with the lint's rule ids, the gate script's EXPECT forms and what the hooks would refuse. The build copies it into dist/ with its version filled, the scaffold vendors it as `.mandate/RULES.md`, AGENTS.md section 7 points to it, and rule S9 fails a copy of another version than the vendored bundle. scripts/rules-page.test.ts checks its budget (190 lines, 4,700 words), its citations and its rule ids. (T7.1, T8.3, T8.4)

### Intake and decisions

**Intake.** At intake, after answering what the code, the records and research can answer, the orchestrator restates the goal and records it with the assumptions, the scope and the definition of done. At the Standard and Full profiles the orchestrator chooses the slice id (slice 001 while the brief the scaffold wrote is unfilled; while slice 001 is open on its branch every later piece of work takes the next free number), creates the slice branch in a new worktree while its own session stays on the default branch, and there writes these four items as the opening section of the slice's brief.md under the line `Status: INTAKE`, committed on the slice branch before the bookkeeper and then the planner are dispatched; the bookkeeper commits the roadmap Now row on the slice branch, and the planner completes the brief and leaves that section unchanged. The deliver skill gives the steps in order. At the Minimal profile, which keeps no slice folder, the same four items open the pull request description. (T2.1, T2.2)

**Owner confirmation.** Before planning starts, the owner confirms the restated goal and definition of done by a reply that the orchestrator records beside them: on the brief's Goal line, or at the Minimal profile in the pull request description. A routine change needs no confirmation. (T1.1)

**Structured interview.** For a new feature, an epic or anything hard to reverse, the orchestrator runs a structured interview with the owner: one question at a time, each with a recommended answer. (T2.1, T2.2)

**Orchestrator decisions.** The orchestrator records each decision it makes itself, with the reason and the way to reverse it, in the slice's notes.md or a decision record, and reports it to the owner afterwards, in the report the deliver skill gives at the end of each slice. (T1.3)

**Small sample first.** Before money is spent on a paid service or a large run, the orchestrator tries the method on a small sample and records the result in notes.md. (T3.2)

### How work runs

**Work at the Minimal profile.** One session runs the deliver skill alone and does the planning, building and bookkeeping itself, on a branch named for the work, never `slice/…`, which the Stop hook keeps for a slice with a gate ledger. The pull request description holds what a slice folder holds at the other profiles: the intake items and the tier, the gates written before code, the orchestrator's decisions and the verdict lines; CI passing on the exact head certifies the gates. It merges through a pull request with green CI, and it dispatches a reviewer, as a read-only dispatch, only for tier A work. (T5.2, T5.4, T5.5)

**Work at the Standard profile.** The orchestrator stays on one model and effort for the whole session. It dispatches fresh single-purpose subagents in sequence: the planner, the designer for screens when docs/README.md declares UI: yes, one builder, the reviewers in parallel with one review lane each, one combined fix round by a fresh builder (two rounds at most), and the bookkeeper. (T5.2, T7.4)

**Work at the Full profile.** The orchestrator works as at the Standard profile. It also dispatches the qa role at VERIFY. (T3.3, T5.1)

**Council.** At every profile, the orchestrator convenes a council for each decision T2.3 lists: a plan spanning several slices, a technology or vendor choice, a decision that is hard to reverse, and anything the owner will be asked to rule on; it convenes none for any other decision. The council skill describes how the council runs. (T2.3)

**Council independence.** Council members who read the same material count as one opinion, whatever their reasoning methods. Where independence matters, the orchestrator gives each advisor a different body of evidence, and the chair states in the verdict when the advisors' agreement rests on one shared body of material. (T2.5, T2.4)

**Pre-flight check.** At every profile, the challenger returns PROCEED before each irreversible action. At the Minimal profile the single session dispatches the challenger as a separate subagent. The orchestrator copies its verdict line into notes.md under "Pre-flight and owner gates" (Minimal: the pull request description). (T4.2)

**Release approval.** At every profile a release is an owner gate (FOUNDATIONS.md §4): the orchestrator stops at SHIP until the owner approves the release, and, as for every irreversible action, the challenger returns PROCEED before the release. (T4.2)

**Independent verdict.** A builder never issues the verdict that accepts its own work, and a reviewer never runs on a weaker model tier than the builder whose work it reviews. (T5.2)

**One writer per branch.** One writer works on a branch at a time, and work runs in parallel only for reads and reviews. (T7.4)

**Resuming an agent.** The orchestrator resumes an agent only within five minutes of its last turn, while its cached context is still valid, and otherwise dispatches a fresh one with the brief and the findings so far. (T7.4)

**Dispatch.** Every dispatch carries a tier and, unless it is a read-only dispatch (below), a brief. The orchestrator writes each dispatch from the two templates in the deliver skill's references/briefs.md, filled from the brief. (T7.2, T7.3)

**Merging.** The orchestrator merges only when CI has passed on that exact commit. (T5.5)

**Roster by work type.** The roles dispatched for each type of work (fix, feature, epic, design, incident, content, harness) are listed in skills/deliver/references/roster.md, which is their single source of truth. (T6.2)

### Model tiers and reports

**Model tiers.** Model tiers are defined by role and capability: tier A is the strongest model, tier B the mid model at high effort, and tier C the small model. The current model for each tier is written in one place, docs/workflow-models.md. (T7.3)

**Tier by risk.** Tier A serves security, privacy, money, migrations, access rules, the core path (the flows that do the job the product brief names, which docs/workflow.md lists under "Core path"), public claims and the reviews of these, the planner and the challenger. Tier B serves screens, the wiring of copy, tests, refactors, documents and design reviews. Tier C serves bookkeeping, search and watching CI. (T7.3)

**Assigning a tier.** The orchestrator assigns the model tier of each slice at intake, by the risk classes of T7.3 that the rule above lists, and records it with its reason on the brief's Tier line (at the Minimal profile, beside the intake items in the pull request description); the dispatch repeats it. The planner may propose a higher tier and never a lower one. A brief may raise an agent's default tier and never lowers it. A tier B agent that meets tier A work stops and reports `HALTED: tier A work`. (T7.3)

**New model generation.** When a new model generation arrives, because an alias moves or a new model is adopted for a tier, the three harness audits run before docs/workflow-models.md changes. (T9.2)

**Reports.** Each subagent reports in its role's fixed form, given in its agent file: the verdict first, under 300 words, with each fact tagged verified or inferred. (T7.4)

**Status claims.** A status is stated from an observation made in the same session and quoted in the report, or it is reported as unknown. Command output is read by its summary lines (the pass and fail counts) or by its exit code. (T5.1)

**Cost of each dispatch.** The orchestrator records the token cost each dispatch reports in the slice's notes.md under "Dispatch costs" (Minimal: the pull request description), and at Standard and Full the bookkeeper sums it by role into docs/records/measurements.csv at CLOSE. (T7.5)

### Delivery

**Installing the plugin.** Each adopter installs the plugin once, at user scope, from Mandate's repository added as a local plugin marketplace. The plugin consists of `.claude-plugin/plugin.json`, `agents/`, `skills/`, `hooks/hooks.json` and `scripts/`, and `.claude-plugin/marketplace.json` makes Mandate's repository the marketplace it is installed from. (T8.2)

**Shared hooks.** The plugin ships four shared hooks. Three refuse: each needs jq, refuses without it or past its time limit, and names the rule in every refusal. The first, block-dangerous-git, a Claude Code hook that runs before each Bash command in a session, refuses destructive commands such as `git reset --hard` and `rm -rf`. Its script, scripts/hooks/block-dangerous-git.sh, is the authority on the forms it refuses. The dispatch guard runs before each agent dispatch and refuses one without a tier marker such as `Tier: B`, or without the path of an existing brief unless it is a read-only dispatch. A dispatch passes with a tier marker on a line of its own and, as a separate word, the path of an existing, filled brief, unless it opens with the read-only line. The path form to cite is `docs/slices/<id>-<slug>/brief.md`, relative: the guard looks for it in the session's folder, in every other worktree of the session's repository and in the worktrees of each repository directly under the folder, examines every copy it finds, and passes the first filled one; an absolute path also passes. A copy counts only when its real path lies within the session's folder or one of those worktrees. A brief is still the template, and refused unless a filled brief is cited beside it, when its folder starts with `_`, when its title line or the goal on the Goal line of its Intake section is still the template's own, or when it holds nothing beyond its header (comment lines, the title and a Status line); a title or goal that only mentions a placeholder is not refused. Its script, scripts/hooks/dispatch-guard.sh, is the authority on the forms it accepts. The Stop hook (state-and-gates-guard) is described in section 11. The fourth, the version notice, runs when a session starts and refuses nothing: when the project's `.mandate/VERSION` is older than the plugin's VERSION, it adds one line to the agent's context, and the agent tells the person it works for. (T4.1, T5.4, T7.2)

**Read-only dispatches.** A dispatch whose first line is exactly `Brief: none (read-only)` needs a tier marker and no brief. The dispatch guard refuses it, even with a brief, when the prompt or the subagent type names builder, designer or debugger as a whole word. Otherwise it lets it through for a read-only role, named by a subagent type such as mandate:reviewer or by a prompt line `Role: reviewer`, `Role: challenger`, `Role: qa` or `Role: search`, and it trusts that line as written. Its script, scripts/hooks/dispatch-guard.sh, is the authority on the forms it accepts. (T7.2, T5.2)

**A project's settings.** A project's .claude/settings.json holds its permission rules and its own hooks. The scaffold writes it at every profile from templates/.claude/settings.json with the project's default branch filled in, and never over an existing file, for which it prints the rules that file lacks. The template has two lists: `deny`, for what no agent does in any project (a forced push, skipping hooks, merging past required checks, deleting the repository or changing its visibility, an agent editing the settings files), and `ask`, for the release actions (a push to the default branch, of every branch or of tags, publishing a package, creating, editing or deleting a release or its files, a `gh api` call that names a write method). A release action runs only after the challenger returns PROCEED, when the owner approves its prompt; the owner adds each of the project's own irreversible actions to `ask` by hand, since the template refuses an agent's edit of the file with its editing tools. An agent whose command a rule refuses does not write it another way: it stops that action and reports the refusal to the owner. The rules match command text, so they are a second line behind the hooks, the review and branch protection, never a boundary; docs/permissions.md says what they miss and what each permission mode does to them. (T4.1, T4.2, T8.2)

**Settings above the repositories.** A `.claude/settings.json` in a folder that holds several repositories stays empty, because Claude Code would apply it to every session started in that folder. (T8.2)

**Fallback copy.** Where the plugin cannot be installed, the fallback is a copy of it stamped with its version, never a symbolic link in each repository; a command that keeps such a copy in sync is not yet built. (T8.2, T8.4)

## 11. Hygiene and enforcement

**Scope.** This section governs what mandate-check enforces, the generators, archiving, lessons, measurement, CI wiring, the Stop hook and the harness audits. (T6.2, T9.3)

### Headers and staleness

**Header line.** Every file under docs/ opens with `<!-- layer: state|knowledge|records · status: living|frozen|record|archived · verified: YYYY-MM-DD -->`. A root file carries the same fields in its first comment, and a generated file adds `generated: <source> @ <commit>`. (T6.2, T6.1)

**Layer and place.** A file's layer matches its folder. A file that docs/workflow.md names under `pinned-records:` (paths or globs, where `dir/**` matches every file under `dir` as in gitignore) may carry `layer: records` outside docs/records/, provided docs/README.md lists it, or a glob that covers it, under "Frozen and pinned". (T6.2, T7.2)

**Declared generated files.** A file named under `generated:` in docs/workflow.md carries the `generated:` header too. When the declaration adds `(source: <path>)`, rule K4 fails if that source was committed after the header's commit. (T6.2)

**Frozen files.** A change to a frozen file is made only in a commit whose message names a decision id (instructed; no check applies it). (T1.5)

**Staleness.** The table below sets when a file counts as stale. The lint, mandate-check, applies the STATE.md limits (rules ST2 and ST3); the other limits are instructed; no check applies them, so someone must watch them by hand (docs/roadmap.md, Known gaps). The default branch is the remote's default branch, or HEAD when the repository has no remote; scripts/README-lint.md, at rule ST2, gives the order in which the rule looks for it. (T9.3)

| File | Limit | Result | Requirement |
|---|---|---|---|
| STATE.md | the limits of section 6's Freshness check | FAIL | T6.1, T9.3 |
| living KNOWLEDGE file | not verified for 90 days | WARN | T6.2, T9.3 |
| living KNOWLEDGE file | not verified for 180 days | FAIL | T6.2, T9.3 |
| docs/architecture/overview.md | not read through for 120 days | WARN | T9.3 |
| runbook | not run for 180 days | WARN | T9.3 |

**Records and superseded files.** Files under docs/records/ and docs/_archive/ are checked for hygiene only: the Entry file group, the Single source of truth group and rule S3 skip them; the Hygiene rules still read them, rule H3 checks their headers, and rule S4 warns on a file under docs/records/ whose layer is not records. (T7.2)

### mandate-check

**One command.** The lint, mandate-check, is one command, run from a project root. It reads the profile and version from docs/README.md (Minimal: AGENTS.md), prints each finding with its file, line, rule id (linking to this document) and FAIL or WARN, and exits 1 on any FAIL. (T8.1, T5.4)

**Rule detail.** The detail of each rule (shapes, exemptions, declarations) and the requirement it enforces are in scripts/README-lint.md, beside the code and its fixtures. The list below gives one line per group of rules, and the Hygiene table after it one row per Hygiene rule. (T7.1, T6.2)
- Structure (S1–S9) checks, over tracked files only, that the files the profile and flags require exist, that no retired path exists, that headers are valid, that the declared and vendored versions are within one minor version of the plugin, and that the rules page and gate-check vendored beside the bundle are present at its version. (T8.1, T8.4)
- Budgets (B1–B9) checks every line budget in sections 2 and 5 to 9, the unscoped rules and the read-first chain; B8 and B9 flag a read-first line over 600 characters and a chain over 6,000 words, WARN before 2026-12-14 and FAIL from it. (T7.1)
- Entry file (E1–E6) checks the rules of section 5 on AGENTS.md, CLAUDE.md and nested files. (T6.1, T8.3)
- State (ST1–ST7) checks the verified line, the owner items' single source of truth and their count (rule ST4 warns when STATE.md's number differs from the queue's rows), the empty inbox of section 6, and (rule ST7) the harness-audit line below. (T6.1, T6.2, T9.3)
- Single source of truth (O1–O3) checks that no second status or owner section exists, that the roadmap holds no status prose, and that spec.md and plan.md hold no verdicts. (T6.2)
- Technical (K1–K5) checks decision frontmatter and age, the decision index, the freshness of generated documents, and the sections of runbooks. (T1.5, T6.2)
- Agents and skills (A1–A4) checks the rules A1 to A4 of section 10. (T8.2)
- Disposition (M1) checks that a migration's disposition table matches the tree. (T6.4)
- Not yet built (docs/roadmap.md, Later): the Planning group (every Mermaid block parses, every cited flow id exists, flows.md changes with navigation, an open slice older than 30 days without a note, gates.md before code), the Design group (DESIGN.md frontmatter, code tokens equal to the generated ones, components, user-facing literals that resolve to a words.md id, viewports), and, in Agents and skills, a duplicate found by its description, a complete docs/workflow.md and EVIDENCE stamped only by a script. (T3.3, T5.4, T8.2)

**Hygiene rules.** The Hygiene rules report the shapes in the table below, in the files named there, at the level given. (T4.5, T10.1)

| Rule | Reports | Files read | Level | Requirement |
|---|---|---|---|---|
| H1 | an absolute home path | every tracked Markdown file and every tracked file under .github/ and .claude/ | FAIL | T4.5, T10.1 |
| H2 | a dead relative link | docs/ and the root files | FAIL; WARN under docs/records/ and docs/_archive/ | T6.2 |
| H3 | a records or archive file without a header | docs/records/ and docs/_archive/ | FAIL | T7.2 |
| H4 | an e-mail address in any repository, except one at example.com, one declared under public-emails in docs/workflow.md, or one written after `://` | as H1 | FAIL; WARN in a pinned record of a private repository | T4.5, T10.1 |
| H5 | a secret-shaped value | as H1 | FAIL | T4.5 |
| H6 | an owner name in a public repository or a shared plugin file | as H1 | FAIL; WARN where visibility is not declared public | T4.5, T10.1 |
| H7 | an archive file missing from the archive index | docs/records/ and docs/_archive/ | FAIL | T7.2 |
| H8 | a phone number | as H1 | FAIL | T4.5 |
| H9 | a term from a deny-list, only when the check runs with `--deny-list <file>` | every tracked text file | FAIL | T4.5, T10.1 |
| H10 | a template placeholder left unfilled: a token whose exact text a template holds | the canonical documents, proposed decision records and open slices' briefs, never a path with a segment starting `_` | WARN per file; FAIL in AGENTS.md section 2 or STATE.md's Now section at Standard and Full once docs/records/slices/ holds a tracked file | T6.1, T8.5 |

**Fixtures.** Every check ships with a committed fixture under `scripts/fixtures/<rule-id>/` on which it must FAIL, and a check without one is not merged. (T5.3)

### Generators

**Generator output.** Each generator has a `--check` mode that writes nothing and exits 1 when the committed output is missing or differs from a fresh run; gen-code-map compares only the part above its activity section, so its list of the busiest files may differ. No CI job of an adopted repository runs it yet (see "The mandate-check job" below), and of the generated blocks the lint compares only the decision index with docs/decisions/, by number and status (rule K3). The generators are the following. (T6.2, T8.4)
- gen-schema, with adapters for Drizzle and Supabase (none yet for Prisma), and gen-code-map write the documents of section 8. (T6.2)
- gen-changelog writes CHANGELOG.md from the merged pull requests, which it reads with the GitHub CLI. (T6.2)
- gen-decision-index writes the decision index and gen-roster the role list, both in docs/README.md. (T6.2)
- gen-fleet is not yet built; it will write FLEET.md, a table of the fleet, every repository the owner keeps on Mandate (repository, profile, version, last mandate-check, last cold-start test, open owner items), in the checkout that runs it, regenerated daily. (T8.4)

**Fleet check.** Until gen-fleet exists, `scripts/fleet-check.ts <list of repository paths>` prints, for each repository, the declared version, the version of the copied bundle, the mandate-check result under its own bundle and under the current one, the age of STATE.md, the number of open owner items, and the date and result of the last cold-start test, warning when it is more than 35 days old. The improve skill runs it. (T8.4, T9.3)

### Archiving

**Archiving a file.** A file is archived by moving it to `docs/_archive/<yyyy-mm>/<original path>` and never by deleting it, except a retired generated file. docs/_archive/index.md lists each archived file's original path, the date and the reason. (T7.2, T6.3)

**Records are not read by default.** The RECORDS layer is opened only through a path and line range that a brief cites. (T7.2)

**Monthly archive move.** Once a month the bookkeeper moves to docs/_archive/ the closed slices older than 90 days, the attachments of superseded decisions, records folders over 50 MB after indexing, and any living KNOWLEDGE file that has gone 180 days without being verified and that no open slice cites, after it has been listed in STATE.md's Blocked section for one cycle. The docs-gc script and skill that will perform this move are not yet built. (T7.2, T9.3)

**What the archive move never touches.** The archive move never touches a frozen file, anything an open brief cites, anything a script reads, LICENSE or README.md. (T7.2)

**Older archives.** Archives from before adoption move under `docs/_archive/<yyyy-mm>/`, and a tag's contents or files deleted earlier are restored there when they are still needed. (T6.4, T6.3)

### Lessons and the inbox

**Lessons.** docs/lessons.md holds, for each lesson, its id L-NN, the date, what happened, the cost, the rule, and where the rule now lives. Every AGENTS.md section 6 rule links to a lesson or a decision, and a lesson whose rule has no home is not yet applied. (T9.1, T6.3)

**General lessons.** When the improve skill finds a lesson that applies beyond the repository, the adopter records it in its fork of Mandate or offers it upstream as an issue. A general lesson that is accepted moves into the shared review checklist. (T9.1)

**Lesson ids.** Lesson ids belong to one repository. Shared files (plugin skills, agents and templates) cite a rule by its text and its section of this document and never by a lesson id, because the same id means a different lesson in each repository's register. (T6.2)

**Inbox.** At every CLOSE the bookkeeper drains docs/inbox.md into a slice, a lesson, a decision, an owner item or an archived note, and the inbox is empty on the CLOSE commit. (T6.1, T9.1)

### Measurement

**Measurements.** docs/records/measurements.csv holds every slice (STATE.md §Measurements holds the last seven), one row per role per slice, which the bookkeeper appends at CLOSE from templates/docs/records/measurements.csv. The file records tokens per role per slice, fix rounds, defects after merge, owner minutes per week, the cold-start result, mandate-check findings by rule, gate fire-rates and finding classes. (T7.5, T3.5)

**Reading the measurements.** The improve skill reads the measurements monthly and reports in docs/records/improve/. (T9.3, T3.5)

**Baseline and targets.** The baseline is the builder tokens per slice, measured over the first ten slices after adoption. The targets are half the baseline, one fix round or fewer per slice, no rise in defects after merge, and owner time within the weekly budget the owner sets at adoption (docs/workflow.md, "Owner time budget"). (T7.5, T3.5)

**Token-saving changes.** A change made to save tokens is measured before and after, and it is kept only if defects after merge do not rise. (T7.5)

**Reviewing the model tiers.** The orchestrator reviews the tier assigned to each type of work four weeks after the first row of docs/records/measurements.csv, or when the baseline of ten slices exists, whichever is later, and the tiers stand until then. A tier B work type whose defects after merge did not rise keeps tier B, and any other moves to tier A by decision. (T3.5, T7.3)

### Wiring

**Report-only CI jobs.** A CI job for a check that the repository does not yet pass exits 0 and emits a `::warning` annotation. Such a job does not use `continue-on-error`, because that shows a red check. (T5.5)

**The mandate-check job.** Every adopted repository runs a CI job named `mandate-check`. It checks out the full history (`fetch-depth: 0`), because the State rules read commits, and runs the copied single-file bundle `.mandate/mandate-check.mjs`, which comes from the plugin's dist/ with gate-check, the rules page and their VERSION and needs no secret and no access to Mandate's repository. Running the generators in verify mode in project CI is not yet built. (T5.4, T8.4)

**Branch protection.** Branch protection requires a pull request before merging and the mandate-check job and the project's verification job to pass on the exact head commit, and allows no bypassing, so administrators are held to it too; docs/permissions.md names the three settings on GitHub. (T5.5)

**The Stop hook.** The Stop hook refuses to let the agent finish its response on a slice branch while a gate is unmet, on a close branch without a committed STATE.md change, and on a detached HEAD holding commits that are not on the default branch; SECURITY.md gives the rest, including the repeat stop it lets pass with a warning so that a gate that cannot be stamped cannot trap the session, and its refusal of every stop without jq or git. A stamp typed by hand in the gate-check form and naming a commit in HEAD's history gets past the hook, which does not re-run the gates. Its script, scripts/hooks/state-and-gates-guard.sh, is the authority on the forms it accepts. (T5.4, T6.1)

**Mandate's own CI.** Mandate's CI runs every check against its fixtures, which must fail, and runs mandate-check on the templates, which must pass. (T5.3)

### Harness audit

**Harness audits.** Three read-only audits find harness drift, the gap between what the current model needs and what the harness still assumes: audit-instructions for instructions (finding ids A01…), audit-skills for skills and agents (S01…) and audit-memory for saved memory (M01…). (T9.2)

**Findings.** Every audit finding names the requirement of FOUNDATIONS.md that it serves and takes one decision: keep, rewrite, move, test or retire. A change that would weaken a goal's test is recorded as rejected. (T9.2, T5.3)

**Protected rules.** An audit never retires, and never rewrites in substance, the goals G1 to G8 and their tests (FOUNDATIONS.md §5), owner rulings, memory rules the owner labelled binding, the safety hooks, and lessons whose failure can still occur. A wording correction to a text the owner ruled is a finding for the owner. (T1.5, T9.2)

**Approval.** The owner approves every finding marked needs-the-owner. The orchestrator may rule a finding marked apply-now (mechanical, verifiable, needing no judgement of taste, and touching nothing protected), and it records its authority beside the ruling. No other finding is applied. (T1.3, T9.2)

**After applying.** The auditor verifies the changed files afterwards, and the cold-start skill runs in a fresh session before anyone claims that the harness improved. (T5.1, T9.2)

**Audit schedule.** The audits run after every model upgrade and at least every six months, and the improve skill's signals can call one earlier. An audit that applies no finding may set the next date twelve months on; after two such audits in a row, whether to keep auditing goes to the owner. (T9.2)

**Overdue audits.** docs/README.md (Minimal: the AGENTS.md header) carries `audit: last YYYY-MM-DD · next YYYY-MM-DD`. Rule ST7 warns when the line is missing or when the next date has passed, and it fails 30 days after that date, so that CI turns red. (T9.3)

**Model check date.** docs/workflow-models.md carries `models-verified: YYYY-MM-DD`, and scripts/fleet-check.ts prints that date and warns when it is more than 90 days old. (T9.3)

## 12. Migration

**Scope.** This section governs how an existing repository adopts Mandate: the order of repositories, the thirteen-step procedure and its gates. (T6.4)

### Before a migration

**Order of repositories.** Repositories adopt Mandate one at a time, never in parallel: Minimal repositories first, then Standard, then Full. Among the Standard repositories, the one with the least ongoing work migrates first, and a repository with pending deploys waits until they are done. (T6.4)

**The migration slice.** Each migration is a slice in the repository being migrated, `docs/slices/<id>-adopt-mandate/`, with a brief, a gate ledger and a reviewer who did not make the moves. (T6.4, T5.2)

**Planning a migration.** At the Standard and Full profiles the planner (tier A) first completes the brief with its open questions, then writes the spec, the disposition table and the tasks. The disposition table lists every tracked file with its fate: keep, move, merge or retire. The orchestrator rules the open questions before any builder starts. (T6.4, T2.2)

**Pull requests.** Every pull request of a migration has mandate-check green on its exact head. (T5.5)

**Switching agents.** A repository switches its agents to the plugin only after its documents are on the canonical paths; at the Full profile the challenger must also return PROCEED first. (T6.4, T4.2)

**Budget.** A repository whose migration exceeds the token or owner-time budgets of goal G7 is paused, and the orchestrator reports it to the owner before the next repository starts. (T6.4, T7.5)

**Public repositories.** A public repository runs the owner-name gate from the first commit of its migration. (T4.5)

### The procedure

**The procedure.** The orchestrator runs the following thirteen steps in order. Each step ends with the gate it names, and the next step starts only when that gate passes. A Minimal repository runs steps 2, 3, 4, 9, 10, 12 and 13. (T6.4, T5.4)

1. **Freeze.** The orchestrator confirms that no other slice is open in the repository. A repository with bot commits to its default branch cannot be frozen, so for it step 9 rebases onto the default branch immediately before the pull request and carries any upstream addition to a moved or replaced document into its new home. Gate: the only open slice folder is the migration's. (T6.4)
2. **Inventory.** The planner writes the disposition table and checks it against the tree; a tracked symbolic link counts as present whatever its target, and a dangling one adds a WARN. The builder then runs the repository's full verification command and dependency audit locally, and a failing default branch or an open advisory is fixed in its own slice before the migration continues. The table is checked with `bun scripts/check-disposition.ts <repository> <plan.md>` from a clone of Mandate, which reads the first table under a heading that holds "Disposition" (source, destination, action). Gate: rule M1 passes and the full verification command exits 0. (T6.4, T5.1)
3. **Rehome rules.** The builder turns every rule that lives only in a handover, CLAUDE.md or a risk register into an AGENTS.md section 6 line with a lesson, before anything is archived. Gate: each rule the disposition table marks for rehoming is found in AGENTS.md section 6 or docs/lessons.md. (T6.4, T9.1)
4. **Canonical files.** The builder adds the canonical files from templates/, including the .gitkeep files that keep docs/slices/ and docs/records/ in git, copies the four files of the plugin's dist/ into `.mandate/` (mandate-check.mjs, gate-check.mjs, RULES.md and VERSION, together), adds the pointer to `.mandate/RULES.md` in AGENTS.md section 7, and adds `.mandate/` to the project's own lint and format ignore lists so that the full verification command does not read it. The builder writes STATE.md from the live code, CI and the issue tracker if there is one, never from a handover. The scaffold, `bun scripts/scaffold.ts <repository> … --slice adopt-mandate` from a clone, does this step's copying: it writes only the files that do not exist and prints `kept` for each one that does (for a kept settings file, with each rule it lacks), except that it appends the mandate-check job to an existing `.github/workflows/ci.yml`, printing `updated`, and its generators rewrite the decision index and the role list between their markers in docs/README.md, printing `updated` when they change it. Its generators also rewrite two existing files whole, each printed `updated`: docs/architecture/code-map.md at Full and docs/architecture/schema.md with a database. The same run also writes, where they are missing, the settings file of step 8, the CI job of step 9 and an unfilled docs/slices/001-adopt-mandate/brief.md, which is deleted when the migration slice has another id. Gate: rule S1 passes. (T8.1, T6.1)
5. **Moves.** The builder moves plans to slices or records, decisions to MADR records, engineering notes to the architecture overview or runbooks, and design rules to DESIGN.md, whose tokens follow the two phases of section 9. Domain folders stay where they are, with headers, and older archives move under `docs/_archive/<yyyy-mm>/`. Links in README.md, in docs and in code comments are updated by path only, so that nothing points at a moved file. A move keeps the content word for word apart from the header, redactions and path fixes, and any correction to a moved document is its own slice. Gate: rule H2 reports no dead link and rule M1 passes. (T6.4, T6.2)
6. **Generators.** The builder runs the generators the repository's flags call for. Gate: each generator's `--check` mode passes. (T6.2)
7. **Agents and skills.** The builder enables the plugin, deletes duplicates of shared roles and skills, keeps specialists and overrides within the limits of section 10, completes docs/workflow.md, and checks that no agent or skill file points at a missing path. Gate: rules A1 to A4 report nothing. (T8.2)
8. **Hooks and settings.** The builder reduces the project's settings to permissions and project hooks, each failing closed, and adds every rule of templates/.claude/settings.json the file lacks, with the default branch's name. Gate: settings.json holds those rules and a deny or ask rule for each irreversible action that docs/workflow.md lists. (T4.1)
9. **CI and branch protection.** The builder adds the CI job named `mandate-check`, and branch protection lists the required jobs by their display names. Gate: the pull request shows the mandate-check job passing on its exact head. (T5.5)
10. **Cold-start test.** The orchestrator runs the cold-start skill. Gate: the fresh agent answers every question of the cold-start skill correctly. (T6.1)
11. **Issue tracker.** If docs/workflow.md names an issue tracker, the bookkeeper reconciles it with the repository, and the repository is correct where they differ. Gate: the tracker holds one open issue per open slice and per owner item. (T6.2)
12. **CLOSE and archive.** The bookkeeper runs the CLOSE list and archives the superseded files. Gate: rule H7 passes. (T7.2)
13. **Learn.** Before the next repository starts, every finding from this migration becomes a lesson, a template change, a script fix or a decision; the adopter records it in its fork of Mandate or offers it upstream as an issue. When Mandate changes, its VERSION moves, and the next repository migrates against the new version. Gate: every finding in the slice's notes.md names where it went. (T9.1, T8.4)

**Upgrading.** The owner updates the plugin, and a repository moves to the new version in one pull request that copies the four files of the release's dist/ into `.mandate/` together, sets the new version in the AGENTS.md header and the docs/README.md declaration, makes the changes the release's CHANGELOG entry lists under "Adopters must", and passes mandate-check. (T8.4)

### Gates and secrets

**Migration gate ledger.** Every migration's gate ledger includes the following gates, whose commands are in templates/docs/slices/_migration/gates.md. (T5.4)
- mandate-check exits 0. (T8.1)
- The full verification command of AGENTS.md section 2 exits 0. (T5.4)
- The committed files hold no personal name, no home path and no secret value, and each grep gate first asserts with `test -e` that every file it scans exists, because `! grep` passes on a missing file. (T4.5, T5.3)
- The project's build command exits 0 where it can run locally; otherwise CI's build job is the gate. (T5.4)

**Secrets in history.** A secret found in a public repository's history is reported to the owner for rotation and redacted in the working tree, and the history is never rewritten. Before a repository is made public, the challenger scans its whole history, changes, commit messages and commit addresses apart (agents/challenger.md). (T4.5)
