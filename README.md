# Mandate

**Mandate is a plugin for Claude Code.** It gives every project you build with AI coding agents the same structure, so that work is handed over, checked and decided on in the same way in every project.

**What it gives you**

- **The same files in the same places, in every project.** Each project has one file that tells an agent how to work there ([`AGENTS.md`](templates/AGENTS.md)), one file that says what is done, what is next and what is blocked ([`STATE.md`](templates/STATE.md)), and a fixed place for everything else. Anyone who knows one project, person or agent, knows where to look in all of them.
- **A project that can be picked up at any point.** The state file is updated each time a piece of work is finished and merged, so nobody has to rebuild a handover later. A new session, another agent or another AI model starts from those files. They are plain text in standard formats that many tools read.
- **The documents a product team keeps.** In all but the smallest projects: what the product is and who it is for, how the system is built, and each decision with its reason. A product with screens also keeps its design rules, and at the largest size how people move through it. The agent that plans the work reads the product and system documents, the agent that designs reads the design rules, and each agent that builds is given the parts its task needs.
- **Questions before work starts.** Before building, an agent states the request back in its own words: the goal, what is in and out of scope, and how it will know the work is finished. It asks about anything unclear. Bigger choices are researched and argued from several sides, including one agent whose job is to disagree, before a recommendation is made. A bigger choice is one that affects several pieces of work, picks a technology or supplier, is hard to undo, or will come to you.
- **Only the important decisions come to you.** You decide direction and money, and you approve large plans, designs and releases. Each decision comes as a one-page brief: the background, the options with their pros and cons, a recommendation, and what happens if you do not answer. Open decisions sit in one list, most urgent first ([`docs/OWNER-QUEUE.md`](templates/docs/OWNER-QUEUE.md); in the smallest projects, a section of [`STATE.md`](templates/STATE.md)). Agents make the smaller choices themselves and write down why.
- **Work that is checked, not only reported.** An agent never approves its own work. In the smallest projects the automatic checks that run on every change decide, and the riskiest work is still reviewed by a separate agent. In every other size a separate agent reviews the work, the pass-or-fail tests are agreed before building, and a script runs them and records the result, so "it passed" is a record and not a claim. Each test is first shown to fail on a deliberately planted fault, to prove it can catch one. Anything that cannot be undone is checked by a separate agent before it happens.
- **A structure sized to the project, and kept current.** There are three sizes: minimal, standard and full. A small project carries a few files; a large one carries the full set. The whole structure is reviewed on a schedule and after each new AI model, so that parts no longer needed are removed.

**What is enforced.** Some rules are enforced by scripts, and by hooks that block an action. Others are instructions to the agent that only a review can catch. The documents say which is which.

**Who it is for.** One person who directs AI coding agents across several projects and wants to judge results, not check every line of code.

**What it runs on.** Mandate works best with Claude Code and builds on Claude Code's own features. It does not replace them.

## What it costs you

The documents call the person who directs the work the owner: you, if you adopt Mandate.

- **Tools.** Every project needs [Bun](https://bun.sh), because its CI (the checks that run on each pull request) runs Mandate's checking script as one copied file with Bun ([decision 0001](docs/decisions/0001-stack.md)). The hooks need jq and refuse the action they check without it. The full list is under [Install and first use](#install-and-first-use).
- **GitHub Actions.** The CI that Mandate writes for a new project is a GitHub Actions workflow, run on every pull request and every push to main. When you adopt an existing repository that already has CI, Mandate's migration steps add only the job that runs Mandate's checking script ([HARNESS.md §12](HARNESS.md#12-migration), step 9); your own build and test jobs stay as they are.
- **Process, by size.** Each size is called a profile. At the minimal profile one session plans, builds and records the work itself, and the checks CI runs on every change take the reviewer's place: the work merges through a pull request once they pass. A separate reviewer is called only for tier A work: work that needs the strongest model, such as security, privacy, money or data migrations. At the standard profile even a one-line fix passes three roles, each a separate agent: a builder, which writes its own tests and then the code; a reviewer, which checks the work and approves or blocks it; and a bookkeeper, which updates `STATE.md` after the merge. A feature adds a planner first, which writes the brief, the plan and the pass-or-fail tests. From the standard profile, a project with screens also gets a designer; the full profile adds the qa role, which checks the running product. At every profile you approve each release, and a separate agent, the challenger, checks anything that cannot be undone before it happens.
- **Model use.** Each of those agents is a separate model session that reads its own brief and files, so a piece of work runs several sessions, not one. The planner and the challenger run on the strongest model.
- **Context in every session.** The descriptions of the plugin's skills and roles are loaded into every Claude Code session before any work starts, so that the session knows when to use them. `claude plugin details mandate@mandate` reports `Always-on:   ~2,103 tok   added to every session` (Claude Code 2.1.221, which calls the figure an estimate; a token is the unit of text a model reads and is billed by). A skill or role costs more each time it is used.
- **Audits.** After each new AI model, and at least every six months, the structure is audited: its instructions, skills and memory are read for anything no longer needed. An audit that changes nothing may set the next one twelve months away ([FOUNDATIONS.md §6](FOUNDATIONS.md#6-tenets-in-priority-order)). Findings that would change one of your rules or one of Mandate's come to you. After two audits in a row that change nothing, you decide whether to keep auditing.
- **One owner.** Mandate assumes one person accountable for each project. It does not fit a team with several owners, or agents working without an owner.
- **Not measured yet.** This repository holds no measurement yet of rework, defects, token use or your time. The one exception is the [worked example](docs/example/README.md), one piece of work rebuilt by a script so that every output in it comes from a command that ran; it counts the rounds of changes and the defects, but not the tokens. [HARNESS.md §11](HARNESS.md#11-hygiene-and-enforcement) says what to record. The cold-start test, which checks that a fresh agent can pick a project up from its files alone ([FOUNDATIONS.md §5](FOUNDATIONS.md#5-goals-and-non-goals)), has not been run yet.

## Install and first use

You need Claude Code with plugin support, [Bun](https://bun.sh), git and jq.

In a session (the second command asks where to install it; user scope installs it for you in every project):

```text
/plugin marketplace add faeezmnoor/mandate
/plugin install mandate@mandate
```

Or from a shell, then confirm:

```sh
claude plugin marketplace add faeezmnoor/mandate
claude plugin install mandate@mandate
claude plugin list
```

```text
  ❯ mandate@mandate
    Version: 0.2.0
    Scope: user
    Status: ✔ enabled
```

The scaffold runs from a clone of this repository and creates the new repository beside it:

```sh
git clone https://github.com/faeezmnoor/mandate
cd mandate
bun run scripts/scaffold.ts ../unitconv --profile standard --name unitconv --ui no --db no --visibility public --slice add-length-units
```

Choose the profile by the project: minimal for a small single-purpose tool, site or scheduled job; standard for a web service or a marketing site; full for a mobile or web app with releases, design and data ([HARNESS.md §3](HARNESS.md#3-profiles)). The scaffold reports 0 FAIL, 12 WARN: one warning for each of the 11 files that still hold a template placeholder for you to fill, and one for the LICENSE it leaves to you. The `new-project` skill runs the same script in a session. An existing repository is migrated, never scaffolded over. [docs/quick-start.md](docs/quick-start.md) takes the new repository through its first piece of work (a slice, which `--slice` names), with the output of each command, and its section 5 covers migration.

## How it works

Coding agents build ahead of what was agreed, report work as finished that only its author checked, and start each session without the last one's state. [FOUNDATIONS.md §3](FOUNDATIONS.md#3-the-problems-this-addresses) traces seven such failure modes, and each part of Mandate answers one or more of them.

### What carries each point

Each point of "What it gives you" is held in two ways. Part of it is an enforced rule: the lint, Mandate's checking script (mandate-check), fails in CI when a project's files break a rule, and a hook, a script Claude Code runs before an action or when the agent finishes its response, refuses the action. The rest is an instructed rule: the role and skill files tell the agent what to do, and only a review catches it when the agent does not.

| The point | What a script or hook holds the agent to | What the agent is told to do, which only a review can catch |
| --- | --- | --- |
| The same files in the same places | The lint fails when a required file is missing, a retired file remains, a document's header does not match its folder, or `AGENTS.md` or `CLAUDE.md` loses its fixed shape. | Put every other file where Mandate's file map says it goes. |
| A project that can be picked up at any point | The lint fails when `STATE.md`'s check date is missing or out of date. A hook stops the bookkeeper finishing without a `STATE.md` change; a second try gets through. | Keep `STATE.md` true about what is done, next and blocked, and update it after each merge. |
| The documents a product team keeps | The lint fails when a document the profile requires is missing or past its length limit, or when the list of decisions is out of date. | Keep each document true and within its sections. The planner reads the product and system documents, the designer reads the design rules, and each brief names the parts a builder needs. |
| Questions before work starts | A hook refuses to start an agent without a model tier and, unless the agent only reads, without a brief file that exists. No script reads what the brief says. | Restate the request, ask about anything unclear, record your confirmation, and have each bigger choice argued by a council of agents. |
| Only the important decisions come to you | From the standard profile up, the lint fails when `STATE.md` lists items for you instead of pointing to `docs/OWNER-QUEUE.md`, or an entry there has no link to its decision page. | Bring you only direction, money and large approvals, each as a one-page brief; keep the list most urgent first; write down why agents made each smaller choice. |
| Work that is checked, not only reported | CI runs the lint. A script records only agreed tests that pass; a hook stops the agent finishing without those records, but a hand-typed one or a second try gets through. No script checks who reviewed. | From the standard profile, have a separate agent review the work; agree the tests first and show each fails on a planted fault. Have the challenger check what cannot be undone. |
| A structure sized to the project, and kept current | The lint fails when no profile is declared or a required file is missing. Once the next audit date has gone by it warns, and fails 30 days later; no script checks that an audit ran. | Audit the structure after each new AI model and at least every six months, or twelve after an audit that changed nothing, and remove what is no longer needed. |

**Where each point lives.** This list is the detail behind the table, for readers who want the files, scripts and rule ids; the rest of the page does not depend on it. [docs/anatomy.md](docs/anatomy.md) shows the whole of a project: its files at each profile, and who writes and reads each document. The rule ids are the lint's; [scripts/README-lint.md](scripts/README-lint.md) lists every rule. A rule that fails makes the lint, and so CI, fail; a rule that warns is reported and the lint still passes.

- **The same files in the same places.**
  - The file map says where each file goes ([HARNESS.md §2](HARNESS.md#2-canonical-file-map)).
  - The scaffold ([scripts/scaffold.ts](scripts/scaffold.ts)) copies the [templates](templates/) and the lint ([scripts/mandate-check.ts](scripts/mandate-check.ts)) into a new project, and the CI it writes runs the lint (see the checked work below).
  - The lint fails when a file the profile requires is missing (S1; a missing LICENSE, or a UI or DB flag not declared, only warns), when a retired file is still there (S2), and when a document's header names a layer that does not match its folder (S4; all three in [scripts/lib/structure.ts](scripts/lib/structure.ts)).
  - It also fails when the sections of `AGENTS.md` are not its eight numbered headings in order (E1), and when `CLAUDE.md` does not start by loading `AGENTS.md` (E4; both in [scripts/lib/entry.ts](scripts/lib/entry.ts)).
- **A project that can be picked up at any point.**
  - Every session first reads [`STATE.md`](templates/STATE.md) and the other files of the read-first chain ([HARNESS.md §2](HARNESS.md#2-canonical-file-map)).
  - The bookkeeper role ([agents/bookkeeper.md](agents/bookkeeper.md)) and the [bookkeeping skill](skills/bookkeeping/SKILL.md) update `STATE.md` after each merge. The [cold-start skill](skills/cold-start/SKILL.md) tests whether a fresh agent can pick the project up from those files.
  - The Stop hook ([scripts/hooks/state-and-gates-guard.sh](scripts/hooks/state-and-gates-guard.sh)) acts on the branch that records a merge (`close/<id>-<slug>`). It refuses to let the agent finish until `STATE.md` has a committed change on that branch. A second attempt straight after a refusal gets through, with a warning.
  - The lint fails when the `verified:` line of `STATE.md`, its check date and commit, is missing or unreadable (ST1), when that commit is missing or more than 20 commits behind the main branch (ST2), and when the date is more than 14 days before the latest commit (ST3; all three in [scripts/lib/state.ts](scripts/lib/state.ts)).
  - It also fails when the files read first pass 600 lines (B5, [scripts/lib/budgets.ts](scripts/lib/budgets.ts)), and when `AGENTS.md` uses terms only Claude Code understands (E3, [scripts/lib/entry.ts](scripts/lib/entry.ts)).
- **The documents a product team keeps.**
  - From the standard profile a project keeps a product brief, an architecture overview and its decision records. A project with screens also keeps [`DESIGN.md`](templates/DESIGN.md) from the standard profile, and the user flows and the design documents at the full profile. Each starts from a template ([templates/docs/](templates/docs/)).
  - The planner role ([agents/planner.md](agents/planner.md)) reads the product brief and the parts of the architecture overview and the user flows its task names. The designer role ([agents/designer.md](agents/designer.md)) reads `DESIGN.md`.
  - The brief of each piece of work ([template](templates/docs/slices/_template/brief.md)) has a "Files to read" list that gives a builder the parts its task needs.
  - The lint fails when a document the profile requires is missing (S1, [scripts/lib/structure.ts](scripts/lib/structure.ts)), when a file is past its length limit (B1) or a section of the product brief or the overview is past its limit (B6; both in [scripts/lib/budgets.ts](scripts/lib/budgets.ts)), and when the list of decisions in `docs/README.md` does not match `docs/decisions/` (K3, [scripts/lib/technical.ts](scripts/lib/technical.ts)).
- **Questions before work starts.**
  - The instructions are in the intake step of the [deliver skill](skills/deliver/SKILL.md), in the opening section of each brief and its open-questions table, in the [council skill](skills/council/SKILL.md), with independent advisors, a devil's advocate and a chair, and in the planner role.
  - The dispatch guard ([scripts/hooks/dispatch-guard.sh](scripts/hooks/dispatch-guard.sh)) refuses to start a separate agent without a model tier and a brief file that exists. A reviewer, challenger, qa or search agent whose task starts `Brief: none (read-only)` needs only the tier.
  - It checks that the brief exists, not what it says.
- **Only the important decisions come to you.**
  - [`docs/OWNER-QUEUE.md`](templates/docs/OWNER-QUEUE.md) and the [decision record template](templates/docs/decisions/_template.md) together make the one-page decision brief. At the minimal profile the list is the owner items section of `STATE.md`.
  - The decision rights are in [FOUNDATIONS.md §2](FOUNDATIONS.md#2-terms). Agents record their smaller choices in the notes of each piece of work.
  - From the standard profile up, the lint fails on a line of the owner items section of `STATE.md` that does not point to `docs/OWNER-QUEUE.md` (ST4). It reads only `STATE.md`, so an item for you written in another file passes.
  - It fails on an entry of `docs/OWNER-QUEUE.md` with no link to its decision page, or struck through (ST5; ST4 and ST5 are in [scripts/lib/state.ts](scripts/lib/state.ts)).
  - It fails on a decision record without a valid status, date or deciders (K1), and on a decision proposed for more than 30 days (K2), which only warns when the record says what it waits on (both in [scripts/lib/technical.ts](scripts/lib/technical.ts)).
- **Work that is checked, not only reported.**
  - From the standard profile up, each piece of work keeps its pass-or-fail tests in a list, its gate ledger (`gates.md`, [template](templates/docs/slices/_template/gates.md)).
  - [scripts/gate-check.ts](scripts/gate-check.ts) runs each test and records each test that passes. It clears the earlier record of a test that fails or cannot be run.
  - The Stop hook acts on the branch of a piece of work (`slice/<id>-<slug>`). It refuses to let the agent finish while a test has no record. It does not rerun the tests, and it lets through a hand-typed record in the script's form and a second attempt straight after a refusal ([SECURITY.md](SECURITY.md)).
  - That only the script writes the records is not checked yet ([HARNESS.md §11](HARNESS.md#11-hygiene-and-enforcement)). The template's last test reads the reviewer's APPROVE or BLOCK line, not who wrote it.
  - The reviewer and challenger roles ([agents/reviewer.md](agents/reviewer.md), [agents/challenger.md](agents/challenger.md)) and the [review](skills/review/SKILL.md) and [gates](skills/gates/SKILL.md) skills hold the instructions. At the minimal profile a reviewer is called only for tier A work; otherwise CI passing on the exact commit is the review (the deliver skill, stage 4).
  - The block-dangerous-git hook ([scripts/hooks/block-dangerous-git.sh](scripts/hooks/block-dangerous-git.sh)) refuses destructive git and delete commands as typed.
  - The CI workflow the scaffold writes ([template](templates/.github-ci-minimal.yml)) runs the lint on every pull request and every push to main. When Mandate writes the whole workflow, it also runs the test command `AGENTS.md` declares, and that job passes with a notice while none is declared.
  - If the folder the scaffold writes into already has CI, it appends only the lint's job to `ci.yml` when `jobs:` is that file's last top-level key; otherwise it changes nothing and prints the job for you to add by hand. Beside other workflows and no `ci.yml`, it writes the lint's job as a workflow of its own, and a workflow that already runs the lint is left as it is.
  - The lint fails when `AGENTS.md` does not declare exactly one full test command (E6, [scripts/lib/entry.ts](scripts/lib/entry.ts)).
  - A permission rule you add to the project's `.claude/settings.json` for each action that cannot be undone is enforced by Claude Code, but no check confirms it is there.
- **A structure sized to the project, and kept current.**
  - The three profiles ([HARNESS.md §3](HARNESS.md#3-profiles)) are chosen when the scaffold creates the project.
  - The [audit-instructions](skills/audit-instructions/SKILL.md), [audit-skills](skills/audit-skills/SKILL.md) and [audit-memory](skills/audit-memory/SKILL.md) skills run the audits. The [improve skill](skills/improve/SKILL.md) reads the records of your projects and proposes changes.
  - The lint fails when no profile is declared (S8) and when a file the profile requires is missing (S1; both in [scripts/lib/structure.ts](scripts/lib/structure.ts)).
  - The audit line, `audit: last YYYY-MM-DD · next YYYY-MM-DD`, is in `docs/README.md`, or at the minimal profile in the first 12 lines of `AGENTS.md`. The lint warns when that line cannot be read, when it is missing, and when its next date is before the date of the latest commit; 30 days after the next date it fails (ST7, [scripts/lib/state.ts](scripts/lib/state.ts)). It reads the date line, not whether an audit ran.

A rule the lint enforces holds where the lint runs. Once it is in the project's CI (the scaffold or, for an existing repository, the migration puts it there; if the scaffold cannot, it prints the job for you to add), it runs on every pull request; a failing run stops a merge only when the project's branch protection on GitHub requires it, which you set yourself ([HARNESS.md §11](HARNESS.md#11-hygiene-and-enforcement)). [SECURITY.md](SECURITY.md) says what each of Mandate's four hooks does and what gets past the three that refuse.

```mermaid
flowchart LR
  A([The agent]) --> E
  A --> I
  subgraph E ["Enforced: a script or hook holds the agent to it"]
    H1["block-dangerous-git refuses destructive git commands"]
    H2["The dispatch guard refuses a separate agent without a brief and a tier"]
    H3["The Stop hook refuses to finish while a test has no record; a second attempt gets through"]
    L["The lint fails CI when files, state or decision records break a rule"]
    G["gate-check records each test that passes"]
  end
  subgraph I ["Instructed: written in a role or skill file"]
    Q["Restate the goal, ask, hold a council"]
    V["Have the work reviewed; show each test fails on a planted fault"]
    C["Have the challenger check anything that cannot be undone"]
  end
  I --> RV["A review by an agent that did not build the work"]
```

In words: an enforced rule is held by code. Three hooks refuse an action when the agent attempts it (the Stop hook lets a second attempt straight after through), and a fourth tells the agent, as a session starts, when the project's copies are older than the plugin, so that the agent tells you; the lint fails CI when a project's files break a rule, and gate-check records each test that passes. An instructed rule is text in a role or skill file that the agent is told to follow; when the agent does not follow it, only a review by an agent that did not build the work can catch it.

### How a piece of work moves

The orchestrator is your own Claude Code session, the one you type into (Claude Code's documentation calls it the main conversation); each other role is a separate agent started fresh for one job (a subagent). You confirm each restated goal, answer the decisions in `docs/OWNER-QUEUE.md`, and approve large plans, designs and releases.

```mermaid
flowchart TD
  Y([You ask for something]) --> R["The orchestrator restates the goal and asks what is unclear"]
  R --> C{"Do you confirm?"}
  C -->|no| R
  C -->|yes, or a routine change| P["The planner writes the brief, the plan and the pass-or-fail tests"]
  P --> D{"A bigger choice?"}
  D -->|yes| K["A council argues it, and you approve a large plan"]
  K --> B
  D -->|no| B["A builder writes its own tests first, then the code"]
  B --> V["All of the project's tests and checks pass"]
  V --> RV["Separate reviewers, one concern each"]
  RV -->|changes needed: at most two rounds of changes| B
  RV -->|approved| M["Merge once CI passes on that exact commit"]
  RV -.->|full profile only| Q["The qa role checks the running product"]
  Q -.-> M
  M --> S["The bookkeeper rewrites STATE.md"]
  M -.->|a release| RL["At every profile, you approve each release"]
  X["At any step, before anything that cannot be undone: the challenger must answer PROCEED"]
  classDef aside stroke-dasharray: 5 5
  class Q,RL,X aside
```

In words: you ask for something, and the orchestrator states the goal back to you and asks about anything unclear until you confirm it; a routine change, one a revert undoes that adds no dependency and changes nothing a user sees, needs no confirmation. The planner writes the brief, the plan and the pass-or-fail tests. A bigger choice goes to a council first, and a large plan to you. A builder writes its own tests first and then the code, until all of the project's tests and checks pass. Separate reviewers each check one concern; when they ask for changes, a fresh builder makes them, in at most two rounds of changes. At the full profile only, the qa role then checks the running product. The work is merged once CI passes on that exact commit, and the bookkeeper rewrites `STATE.md`. At every profile you approve each release. At any step, before anything that cannot be undone, the challenger must answer PROCEED. The diagram shows a feature at the standard profile; a fix skips the planner, and for a product with screens the designer works between the planner and the builder.

The rules rest on ten ranked principles (the Foundations call them tenets), and the rank decides which gives way when two cannot both be met ([FOUNDATIONS.md §6 and §7](FOUNDATIONS.md#6-tenets-in-priority-order)).

## How it relates to similar projects

For readers who know the field: a harness is everything around a model that steers it or checks its work, and [docs/claude-code-and-models.md](docs/claude-code-and-models.md) says what kind of harness Mandate is, what it does with each of Claude Code's own features, and which of its parts a stronger model may no longer need. The glossary in [FOUNDATIONS.md §2](FOUNDATIONS.md#2-terms) maps Mandate's parts to the field's other terms: an enforced rule is held by a computational control, either a guard that refuses an action (a hook or a permission rule) or a sensor that fails a check (the lint or a gate); an instructed rule is carried by an inferential guide, such as a role or skill file, and a review, an inferential sensor, catches a breach of it. [docs/architecture/overview.md](docs/architecture/overview.md#guides-guards-and-sensors) draws the classes.

Spec Kit gives a repository a spec, a plan and tasks; Kiro writes requirements, design and tasks; Superpowers carries a test-first method as skills and can dispatch a fresh subagent for each task, with a review after each. Mandate takes ideas from all three ([CREDITS.md](CREDITS.md)). Mandate is built around an owner who judges results and does not read each change to the code: a fixed split of decisions (you rule on direction and money; agents decide the rest and record why), tests shown to fail before they count, review by agents that did not build the work, and the same structure and checks in every project.

## Status and limits

Version 0.2.0 ([CHANGELOG.md](CHANGELOG.md)). A release is tagged once the owner approves it; the plugin installs from the repository's main branch.

- Some rules have no script or hook behind them yet; [docs/roadmap.md](docs/roadmap.md) lists them.
- The lint does not check diagrams written in Mermaid (the text format of the two diagrams above), and does not compare design tokens (the named colours, sizes and fonts a design uses) with the code.
- block-dangerous-git reads the command as typed: flags built at run time and scripts run by path pass ([SECURITY.md](SECURITY.md)).
- Windows is not tested.

## Links

- [docs/quick-start.md](docs/quick-start.md): install to a first piece of work merged.
- [docs/example/README.md](docs/example/README.md): one finished slice.
- [docs/architecture/overview.md](docs/architecture/overview.md): how the plugin, the copied lint and CI relate.
- [FOUNDATIONS.md](FOUNDATIONS.md), [HARNESS.md](HARNESS.md): principles and operating rules.
- [CREDITS.md](CREDITS.md): the sources Mandate draws on.
- [CONTRIBUTING.md](CONTRIBUTING.md): a change of rule starts as a decision record.
- [SECURITY.md](SECURITY.md): reporting a vulnerability, and what the hooks do and do not protect against.
- Licence: MIT ([LICENSE](LICENSE)).
