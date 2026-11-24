<!-- layer: knowledge · status: living · verified: 2026-11-24 -->
# Mandate, Claude Code, other tools and newer models

This page answers three questions: how Mandate relates to Claude Code and its own features, what of a Mandate project another agent, tool or AI model can use, and whether Mandate stays necessary as models improve.

Words this page uses:

- **Slice**: one change, merged in one pull request, with its own folder while it is open.
- **Brief**: the file that tells an agent a slice's goal and which files and lines to read.
- **Lint** (mandate-check): the script that checks a project's files against Mandate's rules on every pull request, each rule with a short id such as S1.
- **Profile**: a project's size: minimal, standard or full.
- **Owner**: the person who decides the product's direction and money.
- **Orchestrator**: the main Claude Code session, which plans the work and hands each job to a role.
- **Role**: one of Mandate's agents, each with a file that says what it reads and does; a session starts it fresh for one job.
- **Subagent**: an agent a session starts fresh for one job; each role runs as one.
- **Planner**: the role that plans a slice.
- **Reviewer**: the role that reviews work it did not build.
- **Challenger**: the role that checks before anything that cannot be undone.
- **Skill**: a written procedure an agent loads when it needs it.
- **Hook**: a script Claude Code runs at a set point, which can refuse an action.
- **Plugin**: the package that installs Mandate's roles, skills, hooks and scripts in Claude Code.
- **Council**: agents that argue a significant decision before it is made, one of them arguing against.

The glossary in [FOUNDATIONS.md §2](../FOUNDATIONS.md#2-terms) defines every term in full, and [anatomy.md](anatomy.md) shows the files this page refers to.

## The problems any setup around a coding agent has to deal with

A harness is everything around a model that steers it or checks its work. In the field's terms Mandate is an outer harness, Birgitta Böckeler's term for the harness a coding agent's users build around it for their own work (CREDITS.md). [README.md](../README.md#how-it-relates-to-similar-projects) compares it with similar projects. Whoever builds one around a coding agent meets the same problems. An enforced rule is one a script, a hook or a permission makes true; an instructed rule is one the agent is told to follow, and only a review catches a breach of it.

| Problem | How Mandate handles it | Enforced or instructed |
| --- | --- | --- |
| A model holds a limited amount of text at once (its context window), and text it does not need makes its work worse | Each session first reads only the read-first chain (the files every session reads first), at most 600 lines; each subagent reads its brief and the line ranges the brief cites, and returns a report of at most 300 words; a skill's body loads only when the skill is used | Enforced for the chain's 600 lines (rule B5); the lint only warns today on a long line or too many words in it (rules B8, B9), and HARNESS.md §11, "mandate-check", says when that becomes a failure; the rest instructed |
| A new session remembers nothing of the last one | STATE.md says what is done, next and blocked, and is rewritten when each slice closes; owner rulings and lessons are committed to the repository | Enforced: the lint fails a missing or stale verified line (rules ST1 to ST3), and the Stop hook will not let the agent finish closing a slice until STATE.md has a committed change. Whether STATE.md is true is instructed |
| An agent reports its work as done, fluently, whether or not it works, and an author checking its own work misses its own mistakes | Pass-or-fail checks for each slice are written before building and recorded only by the gate-check script; an agent that did not build the work reviews it and plants faults to prove the tests catch them; a merge waits for CI (the automatic checks run on every pull request) on the exact commit | Enforced: gate-check records a result only when the check passes, and the Stop hook will not let the agent finish building a slice while a check has no result. Review is instructed |
| An action that cannot be undone, taken on one agent's judgement | The block-dangerous-git hook refuses destructive git and delete commands as typed; a project's .claude/settings.json is to deny each irreversible action it lists; the challenger checks the state before such an action and answers PROCEED or STOP | Enforced for the commands block-dangerous-git reads. Claude Code enforces the permission denies once someone writes them, and no check confirms they are written. The pre-flight check is instructed |
| Cost in tokens, money and the owner's time | The profile sets how many roles and stages a project runs; the model tier (the class of AI model a role runs on: strongest, mid or small) is chosen by risk; briefs cite line ranges instead of whole files | The dispatch guard, the hook that checks each hand-off to a subagent, refuses a subagent dispatch without a model tier; the rest instructed, and not measured yet |
| A request read wrongly | The orchestrator restates the goal, scope and definition of done and the owner confirms it; a bigger request gets a structured interview; the planner lists open questions before planning | Instructed; the dispatch guard only checks that a brief exists |
| Decisions made by the wrong party, or put to the owner badly | The owner decides direction and money through one-page decision briefs in one list; a council argues a significant decision (a plan that spans several slices, a choice of technology or supplier, a decision that is hard to undo, or one the owner will be asked to rule on); agents record the rest with the reason | Instructed; the lint checks only the links to decision records and how long one stays proposed (rules ST5, K2) |

The Stop hook refuses only once: if the agent tries to finish again straight after, it lets it, and it accepts a result typed by hand into the slice's list of checks (its gate ledger), in the form the script writes. [FOUNDATIONS.md §3](../FOUNDATIONS.md#3-the-problems-this-addresses) traces the seven failure modes behind these problems, and [SECURITY.md](../SECURITY.md) says what each hook refuses and what gets past it.

## What any tool can read, and what needs Claude Code

```mermaid
flowchart LR
  subgraph N["Usable by any tool: plain text in open formats, and a lint that runs with Bun"]
    A["AGENTS.md: how to work here"]
    S["STATE.md and docs/: state, product documents, decisions"]
    SL["Slice folders: brief, plan, gate ledger"]
    F["Formats: Markdown, MADR records, Mermaid, DESIGN.md"]
    L["The lint in .mandate/, run with Bun, and the CI job"]
  end
  subgraph C["Needs Claude Code and the plugin"]
    CL["CLAUDE.md and .claude/rules: lines only Claude Code reads"]
    R["The nine roles, as subagents"]
    K["The fourteen skills: an open format, with bodies written for Claude Code"]
    H["Three hooks: block-dangerous-git, dispatch guard, Stop hook"]
    P["Permission denies in .claude/settings.json"]
  end
  AG(["Any agent or AI model"]) --> N
  CC(["Claude Code with the plugin"]) --> N
  CC --> C
```

In words: the files a project keeps are plain text in standard formats that many coding tools read: AGENTS.md, STATE.md, the documents under docs/, the slice folders, the decision records, the diagrams and DESIGN.md. Beside them, and not plain text, the lint is a single script copied into the project's `.mandate/` folder that runs with Bun, a program that runs JavaScript and TypeScript, in CI or by hand. What needs Claude Code and the plugin is the machinery: CLAUDE.md and the rule files, the roles as subagents, the skills, whose format is open but whose bodies are written for Claude Code, the three hooks and the permission settings.

The structure keeps the shared files free of Claude Code's own terms. AGENTS.md holds no slash command (a Claude Code command typed after a slash), none of the words hook or subagent, and no name of a Claude model, and the lint fails it when it does (rule E3). Lines only Claude Code understands go in CLAUDE.md and `.claude/`. AGENTS.md is plain Markdown and stays small, and a project keeps none of the files that [HARNESS.md §5](../HARNESS.md#5-the-entry-file), "Other runtimes", names for one other tool (its own folder and its override file), so that none overrides AGENTS.md; no script checks that part.

Mandate works best with Claude Code, where the plugin adds the shared roles, the skills, the hooks and the checks. Handover between sessions, agents and AI models rests on the plain-text files: a new session, another agent or another AI model starts from AGENTS.md and STATE.md. The cold-start test has not been run yet: a fresh agent with no memory of earlier work is given only the read-first chain, on each of two model tiers, and must say what is done, next and blocked. Until the same test has passed with another coding tool or model and been recorded, no document names it as able to do this ([FOUNDATIONS.md §5](../FOUNDATIONS.md#5-goals-and-non-goals), G1).

The skills follow the Agent Skills format, an open standard: a folder with a SKILL.md whose frontmatter, the block of settings at the top of the file, holds only `name` and `description`. A description stays under 600 characters with at most one "Not for" clause, and a body within 150 lines. Their bodies are written for Claude Code: they dispatch subagents and rely on its hooks. A project keeps a skill of its own only for its own platform or pipeline, and adds its own rules to a shared skill through a references file; the rest of the rules for skills are in [HARNESS.md §10](../HARNESS.md#10-agents-and-skills), "Skills".

## Working on a project without the plugin, today

An agent in a project that uses Mandate, but without the plugin, can learn from the project's own files:

- what is live, next and blocked, and what waits on the owner (STATE.md, docs/OWNER-QUEUE.md);
- where each fact lives (docs/README.md), and the stack, commands, boundaries and definition of done (AGENTS.md);
- the open slice's goal, scope, rulings, plan, tasks and gate ledger, the list of its pass-or-fail checks (its folder under docs/slices/);
- how to run the lint: `bun .mandate/mandate-check.mjs .`, which needs Bun. CI runs the same lint on every pull request whatever tool wrote the change, and a failing run stops a merge where the repository's settings require the check to pass before a merge (branch protection).

On who decides what, a standard or full project's own files say only this. The opening paragraph of docs/OWNER-QUEUE.md says that only decisions about direction and money, and actions no tool can perform, go to the owner, each as a decision brief: a proposed decision record with the context, the options and the trade-offs of each, a recommendation, and what happens if no answer comes. The brief template in docs/slices/_template/ says that the orchestrator writes the restated goal and chooses the model tier, that the owner confirms the goal unless the change is routine, and that the orchestrator rules each open question before the build starts or sends it to the owner as a decision. The gate-ledger template beside it says that only a script records a check's result. docs/workflow.md lists the roles that are enabled and says that each irreversible action runs only after the challenger returns PROCEED.

It cannot learn, from those files:

- what each role does beyond its name, how work moves through the stages, how a review is done and when a council sits;
- which plans, designs and releases wait for the owner's approval, and that every decision not kept for the owner is the orchestrator's, made with its reason and how to reverse it written down and reported afterwards. These rules live in Mandate's FOUNDATIONS.md, HARNESS.md, skills and role files, which the project does not hold; its docs/workflow.md says the generic contract is Mandate's, without a link to it;
- what a lint finding means: each finding cites a section of HARNESS.md, which is not in the project.

And nothing stops it from breaking the rules the hooks enforce: the three hooks run only in a Claude Code session with the plugin enabled, and the permission denies apply in Claude Code and nowhere else. A project's docs/workflow.md says each irreversible action is blocked by default in `.claude/settings.json` or by a hook. Outside Claude Code nothing blocks it. Inside Claude Code the denies exist only once someone writes them: the scaffold, Mandate's script that creates a project's files, writes no settings file, and no check confirms the denies (docs/roadmap.md lists this among its known gaps). gate-check is not copied into the project: it runs from a clone of Mandate's repository, as docs/quick-start.md shows, so an agent without that clone cannot record a check's result in the way the project requires.

## Claude Code's own features, and what Mandate does with each

Mandate builds on Claude Code's features and does not reimplement them ([FOUNDATIONS.md §5](../FOUNDATIONS.md#5-goals-and-non-goals), non-goals). The middle column is from Claude Code's documentation, opened on 2026-11-24.

| Feature | What it does | What Mandate does with it |
| --- | --- | --- |
| CLAUDE.md and AGENTS.md ([memory](https://code.claude.com/docs/en/memory)) | Claude Code reads CLAUDE.md at the start of every session, and reads a repository's AGENTS.md in its place when there is no CLAUDE.md, or through an `@AGENTS.md` import. Instruction files are context, not enforced configuration | Uses it: a project's CLAUDE.md starts with `@AGENTS.md` (rule E4), so the instructions sit in AGENTS.md, the file many coding tools read. Mandate adds the fixed sections and budgets |
| Plan mode ([permission modes](https://code.claude.com/docs/en/permission-modes)) | Claude researches and proposes changes without making them; edits stay blocked until you approve the plan | Does not use it, and no Mandate file mentions it. The dispatch guard treats Claude Code's built-in Plan subagent like any other subagent: it needs a model tier and a brief. Planning is the planner subagent's job, and its plan, the owner's confirmation and the rulings on open questions are written into the slice folder, where the next session finds them |
| Subagents ([subagents](https://code.claude.com/docs/en/sub-agents)) | Specialised assistants defined in Markdown, each in its own context window with its own prompt, tools and permissions; a plugin can ship them | Uses them: the nine roles are the plugin's subagents. Mandate adds a brief and a model tier on every dispatch, which the dispatch guard checks, and a fixed report form. The planner and search roles ask to be used in place of Claude Code's built-in Plan and Explore subagents; search is the role that looks things up |
| Skills ([skills](https://code.claude.com/docs/en/skills)) | Instructions in the Agent Skills open standard; a skill's body loads when it is used | Uses them: fourteen shared skills, such as deliver, review and council |
| Hooks ([hooks](https://code.claude.com/docs/en/hooks)) | Handlers, such as shell commands, that run at set points in a session; a PreToolUse hook can block a tool call, and a Stop hook can prevent Claude from stopping | Uses them: block-dangerous-git and the dispatch guard run before a tool call, the Stop hook when the agent finishes responding |
| Permissions ([permissions](https://code.claude.com/docs/en/permissions)) | Allow, ask and deny rules in a settings file, deny first; a Bash rule matches the command as Claude writes it and is not a security boundary around the program | Uses them: each project is to deny its irreversible actions in `.claude/settings.json` (instructed; no check confirms the denies) |
| `/code-review` ([review locally](https://code.claude.com/docs/en/code-review-local)) | Reviews the changes on your branch for correctness bugs, in your own session | Leaves it alone. Mandate's review is the reviewer role: one review lane, a single concern such as design or words, per dispatch, planted faults, and one verdict line written to a file kept with the records |
| Auto memory ([memory](https://code.claude.com/docs/en/memory)) | Claude writes notes from your corrections, per repository, and loads the start of them in later sessions | Does not rely on it: a ruling or a lesson counts only once it is committed to the repository (T6.3, [FOUNDATIONS.md §6](../FOUNDATIONS.md#6-tenets-in-priority-order)). The audit-memory skill reads saved memory for entries that are stale, duplicated or held more strongly by a repository file |
| Scheduled tasks ([scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks), [cloud scheduled tasks](https://code.claude.com/docs/en/routines)) | Re-run a prompt on an interval within a session, or run a saved task in the cloud on a schedule | Leaves them alone. The date of the next harness audit, the scheduled check of whether each part of Mandate is still needed, is a line in docs/README.md, and the lint turns CI red 30 days after that date passes (rule ST7); it reads the date, not whether an audit ran |
| Plugins ([plugins](https://code.claude.com/docs/en/plugins)) | A directory of skills, agents, hooks and other parts that Claude Code installs and loads as one unit, usually from a marketplace | Mandate is delivered as one plugin |

## Staying necessary as models improve

Every part of a harness encodes an assumption about what the model cannot do on its own, and such assumptions go stale as models improve ([Anthropic, "Harness design for long-running application development"](https://www.anthropic.com/engineering/harness-design-long-running-apps), 24 March 2026). Some of Mandate's parts make up for what today's models do badly; others say who has authority and what the record must show, which a better model does not change.

| Part | What it makes up for | Would a stronger model remove the need? |
| --- | --- | --- |
| The read-first chain and its budget; briefs that cite line ranges | A limited context window, and worse work from text the task does not need | Possibly in part, as models hold and use more text well; tokens still cost money |
| Restating the request; the structured interview | An agent answers the question it was given, even when the owner meant another | Possibly in part; the owner's recorded confirmation stays, because it says what the owner agreed |
| The council and its devil's advocate | One agent in one pass anchors on its first idea | Possibly |
| How much review a change gets, and how many roles a profile runs | Mistakes an author does not see in its own work | Possibly in part, as fewer mistakes reach review |
| Checks recorded by a script; review by an agent that did not build | An account of work is fluent whether or not the work happened | No: the owner judges results without reading code, so the evidence has to come from something other than the author |
| Guards and the pre-flight check before an irreversible action | A mistake that cannot be corrected afterwards | No: review and revert cannot correct such a mistake afterwards, however rare it becomes, so it waits for an independent go-ahead (T4, [FOUNDATIONS.md §6](../FOUNDATIONS.md#6-tenets-in-priority-order)) |
| Decision rights, decision briefs, the owner queue, owner rulings kept as records | Not a weakness of the model: who may decide what | No |
| STATE.md and the committed records | Sessions that start with no memory, and people and agents who were not there | No, while sessions start empty and other people and agents pick the work up |
| One structure and one lint across projects; the hygiene rules, which keep home paths, e-mail addresses, secrets and other private details out of the files | Not a weakness of the model: shared paths let one check serve every project, and publication cannot be undone | No |

### How a part is retired

Three read-only audits look for parts no longer needed: one for instructions, one for skills and agents, one for the agent's saved memory. Each finding takes one of five decisions: keep, rewrite, move, test or retire. A finding backed only by reasoning, with nothing read or run to show it, takes test, not retire, and a retire names where the protected behaviour still lives ([finding-form.md](../skills/audit-instructions/references/finding-form.md)). An audit never retires the goals and their tests, the owner's rulings, the safety hooks, or a lesson whose failure can still occur. The owner approves each finding the audit marks for the owner; the orchestrator may apply alone only a mechanical finding that needs no judgement and touches nothing protected ([HARNESS.md §11](../HARNESS.md#11-hygiene-and-enforcement), "Harness audit", has the rest).

The audits run after every model upgrade and at least every six months. An audit that applies no finding may set the next date twelve months on, and after two such audits in a row, whether to keep auditing goes to the owner. The lint checks only the date line (rule ST7); running the audits is instructed.

### How removing a part can be tested

One published method is to remove one part at a time and compare the results with and without it, as the author of the Anthropic article above did. Claude Code's `claude plugin eval` can run each test case of a plugin with and without the plugin, with `--ablation with-without`, to measure what the plugin adds ([plugin evals](https://code.claude.com/docs/en/plugin-evals)). Mandate has no such suite and no set of recorded runs to compare a change against (not built; docs/roadmap.md lists it among its known gaps), and it holds no measurement of rework, defects, tokens or the owner's time. Whether Mandate, or any one of its parts, earns its cost has not been measured.

## Using the ideas in another setup

The ideas can be adopted one at a time, in this order, each building on the one before:

1. **An entry file and a state file, with line budgets.** One file says how to work in the project and one says what is done, next and blocked, each kept within a line budget, and a piece of work counts as done only once the state file is updated. Mandate: AGENTS.md and STATE.md ([HARNESS.md §5](../HARNESS.md#5-the-entry-file), [§6](../HARNESS.md#6-state-and-handover)).
2. **One place for each fact, and three layers.** A table says where each kind of fact lives, other files point to a fact instead of copying it, and every document belongs to one of three layers (state, knowledge, records), named in a header on the file. Mandate: docs/README.md and [the three kinds of document](anatomy.md#three-kinds-of-document).
3. **A lint in CI.** One check for the required files, the budgets and the headers, in which each rule comes with a small sample project it must fail on; start with a few rules and add one for each lesson learned. Mandate: mandate-check and its fixtures ([scripts/README-lint.md](../scripts/README-lint.md)).
4. **A brief and a gate ledger for each piece of work.** A brief cites the line ranges an agent is to read, a ledger lists pass-or-fail checks whose results only a script records, and reviewers plant faults to show the checks catch them. Mandate: the slice folder ([HARNESS.md §7](../HARNESS.md#7-planning-documents)), gate-check and the review skill.
5. **Shared roles and skills in one place.** The roles and skills are kept once for every project, with two guards: one refuses a dispatch to an agent without a brief, and one blocks destructive git commands. Mandate: the plugin's agents/ and skills/, the dispatch guard and block-dangerous-git ([SECURITY.md](../SECURITY.md)).
6. **Generators.** A script writes anything that would otherwise be a hand-written copy of the code, such as the schema, the code map and the decision index. Mandate: [what is generated](anatomy.md#what-is-generated).

The tool-neutral choices are AGENTS.md, the Agent Skills format, decision records in MADR (a common template for them), Mermaid diagrams (drawn from text), DESIGN.md and a lint that is a single file with no dependencies beyond Bun. What is specific to one tool, the hooks, model names and slash commands, is kept out of AGENTS.md (rule E3): a project's own lines for Claude Code go in a short CLAUDE.md and its settings in `.claude/`, and the hooks and the model each role runs on come with the plugin. What carries over unchanged is the project's files, the templates and the scripts that run with Bun: the lint, gate-check, the generators and the scaffold. What has to be rebuilt is what Claude Code runs: the role definitions as the new setup's own agents, the skills' own procedures, which dispatch subagents and rely on the hooks, the hooks (bash scripts that read Claude Code's hook input) in the new setup's own way of refusing an action, and the permission rules.

Two parts of Mandate are not among the six: decision rights, which say what the owner decides and how a question reaches the owner (a one-page decision brief, in one list), and a date for the next harness audit, which turns CI red once it is 30 days past.
