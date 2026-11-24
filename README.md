# Mandate

Mandate is a harness for Claude Code: the instructions, subagents, skills, hooks and checks that surround the agent, and the written rules they enforce. It is for one person who directs coding agents across several repositories and does not review their code line by line.

Claude Code is itself an agent harness: it supplies the system prompt, the tools and the loop around the model. Mandate is an outer harness, Birgitta Böckeler's term for the harness that a coding agent's users build around it for their own use case and system ([CREDITS.md](CREDITS.md)). The documents call the person who directs the work the owner: you, if you adopt Mandate.

If you do not read the diffs, something else has to check the work. In Mandate each slice carries a gate ledger, commands with expected results that a script runs and stamps; reviewers who did not build the work seed defects to show the tests catch them; and STATE.md, verified against a named commit, lets a fresh session resume. [FOUNDATIONS.md](FOUNDATIONS.md) §2 defines these terms.

## What you accept

- One accountable owner per product: it will not fit several owners, or agents with no owner.
- Claude Code is the only runtime tested (2.1.221).
- Every repository needs Bun. Decision 0001 chose it over an npm package on Node.js so that CI runs one copied file.
- The profile (minimal, standard or full) sets how many files and stages a repository carries. At the standard profile a one-line fix goes through a planner, a builder, a reviewer and a bookkeeper; the minimal profile runs one session.
- The plugin's skill and agent descriptions enter every session's context before any work starts. `claude plugin details` reports `Always-on:   ~2,123 tok   added to every session`.
- Apart from the worked example's one slice, this repository holds no measurement of rework, defects or token use; HARNESS.md §11 says what to record.

## Install and first use

You need Claude Code with plugin support, [Bun](https://bun.sh), git and jq; without jq every hook refuses the action it checks.

In a session (the second command asks for a scope):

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
    Version: 0.1.0
    Scope: user
    Status: ✔ enabled
```

The scaffold runs from a clone of this repository and creates the new repository beside it:

```sh
git clone https://github.com/faeezmnoor/mandate
cd mandate
bun run scripts/scaffold.ts ../unitconv --profile standard --name unitconv --ui no --db no --visibility public --slice add-length-units
```

It reports 0 FAIL and one warning, for the LICENSE it leaves to you. The `new-project` skill runs the same script in a session. An existing repository is migrated, never scaffolded over. [docs/quick-start.md](docs/quick-start.md) takes the new repository through its first slice, with the output of each command, and its section 5 covers migration.

## How it works

Coding agents build ahead of what was agreed, report work as finished that only its author checked, and start each session without the last one's state. [FOUNDATIONS.md](FOUNDATIONS.md) §3 traces seven such failure modes, and each part of Mandate answers one or more of them.

### Guides, guards and sensors

A guide steers the agent before it acts. A guard refuses a single action at the moment the agent attempts it: a tool call, such as a Bash command or a subagent dispatch, or finishing its response; every guard is computational. A sensor inspects what the agent has produced before the work moves on (to review, merge, release or close) and reports a verdict. A computational control is deterministic, decided by code (a script, a hook, the lint, or Claude Code's own permission check); an inferential control depends on a model's judgement (a model reading a guide, or a reviewer). The glossary, [FOUNDATIONS.md](FOUNDATIONS.md) §2, defines the three classes and credits the source of two of them, guide and sensor; [docs/architecture/overview.md](docs/architecture/overview.md#guides-guards-and-sensors) draws them.

| Part | What it is | Guide, guard or sensor | Where |
| --- | --- | --- | --- |
| The rules | Ten ranked tenets split into numbered requirements; operating rules that cite them | Guide, inferential | FOUNDATIONS.md, HARNESS.md |
| Roles and skills | Nine subagent roles; fourteen skills, such as deliver, review and council | Guide, inferential | agents/, skills/ |
| block-dangerous-git, dispatch guard and permission denies | Refuse destructive git commands (block-dangerous-git, a Claude Code hook that runs before each Bash command in a session), a dispatch without a brief and tier (the dispatch guard, a hook that runs before each subagent dispatch), and each irreversible action a project's settings deny; exceptions in [SECURITY.md](SECURITY.md) | Guard, computational | scripts/hooks/, a project's .claude/settings.json |
| Stop hook | Checks only a branch named `slice/<id>-<slug>` (a slice branch) or `close/<id>-<slug>` (a close branch) and a detached HEAD. Refuses to let the agent finish its response on a slice branch while a gate is unmet, on a close branch without a committed STATE.md change, and on a detached HEAD holding commits that are not on the default branch; it does not re-run the gates, and [SECURITY.md](SECURITY.md) gives the rest | Guard, computational | scripts/hooks/ |
| mandate-check | A lint of 52 rules (required files, budgets, stale state, private data), each with fixtures it must fail or warn on ([counts](docs/architecture/overview.md#containers-c4-level-2)) | Sensor, computational | scripts/mandate-check.ts |
| Gate ledger | gate-check runs each gate's command and, when the result is the expected one, writes the gate's stamp in the EVIDENCE column; a hand-typed stamp in the right form is not detected | Sensor, computational | scripts/gate-check.ts |
| Reviews and the pre-flight check | A reviewer that did not build the work, one review lane per dispatch; the challenger before an irreversible action | Sensor, inferential | agents/reviewer.md, agents/challenger.md |
| Scaffold | Creates a profile's files from the templates; copies the lint into `.mandate/`; adds a CI workflow | Guide, computational | scripts/scaffold.ts |
| Templates | The files a new repository starts from, such as AGENTS.md, STATE.md and a slice's brief, read by the agent | Guide, inferential | templates/ |

### How work flows

```mermaid
flowchart LR
  O([Owner]) -->|request| I[Intake: orchestrator restates goal and done]
  I -->|owner confirms| P[Plan: planner writes brief, spec, plan, gates.md]
  P -->|council and owner gate when large or hard to reverse| B[Build: builder, tests first]
  B -->|full verification command exits 0| R[Review: one reviewer per review lane]
  R -->|BLOCK: fix round, two at most| B
  R -->|APPROVE| V[Verify: QA checks behaviour, full profile only]
  V --> S[Ship: merge after CI passes on the exact head]
  S -->|merged| C[Close: bookkeeper rewrites STATE.md]
  S -.->|before any irreversible action| X[Pre-flight check returns PROCEED]
```

The orchestrator is your own Claude Code session (Claude Code's documentation calls it the main conversation); each other role is a subagent in a fresh context. You confirm each restated goal, answer the decisions queued in docs/OWNER-QUEUE.md and approve releases.

### The ten tenets

The rank matters only when two tenets cannot both be met (FOUNDATIONS.md §7). Statements and requirements: [FOUNDATIONS.md](FOUNDATIONS.md) §6.

| Rank | Tenet | Carried by |
| --- | --- | --- |
| 1 | Owner intent governs | Your confirmation on the brief's Goal line; decisions queued in docs/OWNER-QUEUE.md (both convention) |
| 2 | Instructions and significant decisions are examined before they are acted on | The brief's restated goal and assumptions; the council skill (both convention) |
| 3 | Quality before speed and cost | The definition of done (convention); the full verification command, run by CI (checked) |
| 4 | No irreversible action on one agent's judgement | block-dangerous-git (checked); a permission deny for each irreversible action listed in docs/workflow.md, and the pre-flight check (convention). No check yet proves that every listed action has a deny |
| 5 | Evidence over assertion | gate-check and the Stop hook (checked); reviewers that did not build, seeded defects, merge after CI on the exact head (convention) |
| 6 | State lives in the repository | STATE.md's verified line, lint rules ST1, ST2 and O1 (checked) |
| 7 | Context is a budget | Read-first files within 600 lines, rule B5; a tier on every dispatch, the dispatch guard (checked) |
| 8 | One structure and one set of roles | Lint rules S1 to S9, and A1 against local copies of shared roles (checked) |
| 9 | Failures change the harness | docs/lessons.md (convention); a fixture for every lint rule, the test suite (checked) |
| 10 | Legible to outsiders | Hygiene rules H1 to H9 (checked); these documents (convention) |

Checked: a hook, script, lint rule or test fails without it. Convention: a template or skill step asks for it; only a review notices if it is missing.

## How it relates to similar projects

Spec Kit gives a repository a spec, a plan and tasks; Kiro writes requirements, design and tasks; Superpowers carries a test-first method as skills and can dispatch a fresh subagent for each task, with a review after each. Mandate takes ideas from all three ([CREDITS.md](CREDITS.md)). Mandate is built around an owner who does not read diffs: a fixed split of decisions (you rule on direction and money; agents decide the rest and record why), gates shown to fail before they count, review by agents that did not build the work, and one layout and lint across repositories.

## Status and limits

Version 0.1.0, not yet released ([CHANGELOG.md](CHANGELOG.md)).

- Some requirements have no mechanism yet; [docs/roadmap.md](docs/roadmap.md) lists them.
- The lint does not parse Mermaid or compare design tokens.
- block-dangerous-git reads the command as typed: flags built at run time and scripts run by path pass ([SECURITY.md](SECURITY.md)).
- Windows is not tested.

## Links

- [docs/quick-start.md](docs/quick-start.md): install to a first slice merged.
- [docs/example/README.md](docs/example/README.md): one finished slice.
- [docs/architecture/overview.md](docs/architecture/overview.md): how the plugin, the copied lint and CI relate.
- [FOUNDATIONS.md](FOUNDATIONS.md), [HARNESS.md](HARNESS.md): tenets and operating rules.
- [CREDITS.md](CREDITS.md): the sources Mandate draws on.
- [CONTRIBUTING.md](CONTRIBUTING.md): a change of rule starts as a decision record.
- [SECURITY.md](SECURITY.md): reporting a vulnerability, and what the hooks do and do not protect against.
- Licence: MIT ([LICENSE](LICENSE)).
