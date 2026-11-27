<!-- layer: knowledge · status: living · verified: 2026-11-24 -->
# Quick start

This page takes you from an empty folder to a first piece of work (a slice) merged and closed in a new repository; [README.md](../README.md) says what Mandate is. [docs/example/](example/README.md) keeps the same slice in full, so you can compare each file you produce with a finished one.

## 1. Install

You need Claude Code with plugin support (tested with 2.1.221), [Bun](https://bun.sh), git and jq. The hooks need no coreutils: they use `timeout` or `gtimeout` when one is installed and a bash watchdog otherwise. For the Ship step through a pull request you also need a GitHub account and the [GitHub CLI](https://cli.github.com) (`gh`), signed in; section 2 says when to connect the repository. Without them you merge locally (section 4, Ship).

In a Claude Code session:

```text
/plugin marketplace add faeezmnoor/mandate
/plugin install mandate@mandate
```

The second command opens the plugin panel, where you choose the scope (user, project or local). From a shell the same two steps install at user scope:

```sh
claude plugin marketplace add faeezmnoor/mandate
claude plugin install mandate@mandate
```

```text
Adding marketplace…✔ Successfully added marketplace: mandate (declared in user settings)
Installing plugin "mandate@mandate"...✔ Successfully installed plugin: mandate@mandate (scope: user)
```

So that a new session starts Mandate on its own, paste the three lines of templates/user-claude-md-snippet.md under "## Mandate" in the user-level `CLAUDE.md` of your Claude Code configuration folder, with your own two paths in place of the placeholders.

Confirm what loaded:

```sh
claude plugin details mandate@mandate
```

```text
mandate 0.2.0
...
Component inventory
  Skills (14)  audit-instructions, audit-memory, audit-skills, bookkeeping, build-wave, cold-start, council, deliver, design-process, fix-pass, gates, improve, new-project, review
  Agents (9)  reviewer, search, builder, debugger, designer, qa, challenger, planner, bookkeeper
  Hooks (3)  PreToolUse, SessionStart, Stop  (harness-only — no model context cost)
...
Projected token cost
  Always-on:   ~2,103 tok   added to every session
```

The three hook events carry four hooks: two on PreToolUse (destructive git commands; dispatches without a brief), one on SessionStart (it tells the agent when the project's copies are older than the plugin, and the agent tells you) and one on Stop (unmet gates).

## 2. Scaffold a repository

The installed plugin holds the scaffold, but the commands below run it from a clone of this repository, in a folder named `mandate`; later paths such as `../mandate/scripts/` assume that name. The five answers are the profile, the name, whether it has a user interface, whether it has a database, and whether it is public; `--slice` names the first slice.

```sh
git clone https://github.com/faeezmnoor/mandate
cd mandate
bun run scripts/scaffold.ts ../unitconv --profile standard --name unitconv --ui no --db no --visibility public --slice add-length-units
```

```text
Cloning into 'mandate'...
...
created  README.md
created  AGENTS.md
created  CLAUDE.md
created  STATE.md
settings: default branch main (no remote default and no init.defaultBranch)
created  .claude/settings.json
...
created  docs/slices/001-add-length-units/brief.md
created  .mandate/mandate-check.mjs
created  .mandate/gate-check.mjs
created  .mandate/RULES.md
created  .mandate/VERSION
created  .github/workflows/ci.yml

36 created, 0 kept. LICENSE: not written; the owner chooses (a public repository needs one).
| file | line | rule | spec | level | message |
| --- | --- | --- | --- | --- | --- |
| AGENTS.md | 6 | H10 | HARNESS.md §11 | WARN | 12 unfilled template placeholders, first `<Up to five lines: the product, for whom, what is live today.>`; replace each with this project's own text, or delete the line |
...
| LICENSE | 1 | S1 | HARNESS.md §2, §3 | WARN | LICENSE missing: docs/README.md declares Visibility: public, and a public repository needs a licence or a deliberate all-rights-reserved notice |
...

0 FAIL, 12 WARN
```

The H10 warnings name each file that still holds a template placeholder; they go as you fill the files (below). The scaffold writes your default branch's name into `.claude/settings.json` (docs/permissions.md says what its rules do). The scaffold never puts a template over a file that already exists: it reports that file as `kept`, and for a settings file it keeps, it prints each rule of the template that file lacks; section 5 names the few existing files it does change, each reported as `updated`. Commit the result. In a terminal `git add .` works; inside a Claude Code session block-dangerous-git, a Claude Code hook that runs before each Bash command in a session, refuses it, so the files are staged by path, which works in both:

```sh
cd ../unitconv
git init -b main
git add -- $(git ls-files --others --exclude-standard)
git commit -m "Scaffold from Mandate 0.2.0"
bun .mandate/mandate-check.mjs .
```

```text
...
| STATE.md | 3 | ST2 | HARNESS.md §6, §11 | WARN | the scaffold's verified line, on the first commit: put this commit's short hash in place of 0000000 and commit; from the second commit ST2 fails |
...

0 FAIL, 13 WARN
```

This warning is expected. STATE.md's verified line names the commit its contents were checked against, and the scaffold wrote `0000000` because no commit existed yet; from the next commit on, the check fails until the line is rewritten. Put the first commit's short hash in its place, and say it is the first commit (this form of `sed` works on macOS and Linux), then commit and run the check again:

```sh
sed -i.bak "3s/ at 0000000 by scaffold.*/ at $(git rev-parse --short HEAD) by scaffold, then the first commit/" STATE.md
rm STATE.md.bak
git commit -am "STATE.md: verified line names the first commit"
bun .mandate/mandate-check.mjs .
```

```text
...
| LICENSE | 1 | S1 | HARNESS.md §2, §3 | WARN | LICENSE missing: docs/README.md declares Visibility: public, and a public repository needs a licence or a deliberate all-rights-reserved notice |

0 FAIL, 12 WARN
```

Add a LICENSE of your choice to clear the S1 warning; the H10 warnings clear as you fill each file.

If you will ship through pull requests, connect GitHub now, before the first slice: `gh repo create unitconv --public --source . --push` creates the repository from this folder and pushes main, which runs the checks once; GitHub lets you choose a check only after it has passed in the repository in the past seven days. When that run has passed, protect main in the repository's branch settings with the three settings docs/permissions.md names: "Require a pull request before merging" (if you work alone, see that "Require approvals" under it is not ticked, since GitHub does not let you approve your own pull request); "Require status checks to pass before merging" with the `build` and `mandate-check` checks and "Require branches to be up to date before merging"; and "Do not allow bypassing the above settings". From then on your own push to main is refused too, and every change goes through a pull request. Once the repository has a remote, the verified commit is `git merge-base origin/main HEAD` (HARNESS.md §6).

## 3. What the scaffold created

| File | What it is for |
| --- | --- |
| README.md | The public description: what it is, for whom, how to run it. Never agent instructions. |
| AGENTS.md | What every agent reads first: stack, commands, the one full verification command, boundaries, where facts live. |
| CLAUDE.md | `@AGENTS.md` plus lines only Claude Code understands. |
| STATE.md | Done, next and blocked, with the commit it was verified against. Rewritten at every close. |
| CHANGELOG.md | One entry per merged slice. |
| docs/README.md | The map of where each fact lives; the declared profile, flags and Mandate version. |
| docs/OWNER-QUEUE.md | The only page that asks the owner for anything. |
| docs/roadmap.md | Now, next and later, one line each. |
| docs/workflow.md | This repository's full verification command, roles, irreversible actions and hygiene declarations. |
| docs/inbox.md | Feedback captured during work; empty after every close. |
| docs/lessons.md | Failures with their cost and the rule each produced. |
| docs/product/brief.md | Who it is for, the job, non-goals, success measures. |
| docs/architecture/overview.md | System context, containers and key flows in Mermaid. |
| docs/decisions/ | Decision records in MADR format; 0001 is the stack, accepted as the owner's ruling when the scaffold was given it. |
| docs/slices/ | Open slices, one folder each; `_template/` holds the files a slice starts from. |
| docs/records/ | Closed slices, reviews and measurements; not read by default. |
| docs/_archive/ | Superseded files, moved and indexed, never deleted. |
| .claude/rules/README.md | How to add rule files scoped to paths. |
| .claude/settings.json | The permission rules: what no agent does, and the release actions that ask you first. |
| .mandate/ | Copied from the plugin, all of one version; do not edit: mandate-check (the lint), gate-check (the gate script), RULES.md (Mandate's rules in one page, for an agent working here without the plugin) and VERSION. |
| .github/workflows/ci.yml | A CI template with three jobs. `mandate-check` runs the copied lint. `build` is a placeholder that runs the full verification command from AGENTS.md section 2, and passes with a notice while none is declared. `lint-report` is a placeholder for your linter. Replace both placeholders with your stack's steps. |

Before the first slice, fill AGENTS.md sections 1, 2, 4 and 8, README.md and docs/workflow.md. Compare the example's filled [AGENTS.md](example/unitconv/AGENTS.md) and [docs/workflow.md](example/unitconv/docs/workflow.md): its full verification command is `bun test && bun .mandate/mandate-check.mjs .`, and it declares no irreversible actions. Write "none yet" for a command that does not exist yet; never invent one. Until then rule H10 warns once for each file that still holds a template placeholder; at Standard and Full, a placeholder left in AGENTS.md section 2 or in STATE.md's Now section fails once a slice is on record.

The scaffold creates every file in the table above in one run. Without the scaffold, create them in the order of HARNESS.md §4: README.md, AGENTS.md and CLAUDE.md, then STATE.md, where a minimal repository stops; then docs/README.md and docs/workflow.md, the product brief, the app flows where required, the architecture overview with decision 0001, DESIGN.md where required, the schema after the first migration, and the first slice.

## 4. The first slice

Start Claude Code in the repository. Each stage below names what to type, who acts, and what you should find afterwards. The orchestrator is your own Claude Code session (Claude Code's documentation calls it the main conversation) running the `deliver` skill, which starts on a request such as "build this…" or "fix this…", or when you type `/mandate:deliver`; the subagents it dispatches each start in a fresh context.

**Intake.** Type a request:

```text
Build this: unitconv <value> <from> <to> converts a length between m, km, mi and ft.
```

The orchestrator assigns a model tier (the class of model the work needs, with its reason) and, because this is the first piece of work, takes slice 001: it creates the branch `slice/001-add-length-units` in a new worktree beside the repository, for example `../unitconv-001` (its own session stays on `main`), and there fills the brief the scaffold wrote, `docs/slices/001-add-length-units/brief.md`, at `Status: INTAKE`: the goal restated, the assumptions, the scope and the definition of done. It commits on the slice branch and asks you to confirm. Reply with a confirmation or a correction; your reply is recorded on the Goal line. The bookkeeper then commits the roadmap's Now row on the slice branch, and the orchestrator sets `Status: PLAN` and dispatches the planner, citing the brief as `docs/slices/001-add-length-units/brief.md`; the dispatch guard finds it in the slice's worktree, and refuses it while it is still the unfilled template. Compare [the example's brief](example/unitconv/docs/records/slices/001-add-length-units/brief.md).

**Plan.** The planner adds open questions to the brief, each with a recommended answer, then writes spec.md, plan.md, tasks.md and gates.md from the slice template. The orchestrator rules each question; a question about direction or money comes to you as a decision brief, a proposed decision record linked from docs/OWNER-QUEUE.md. Read the [gate ledger](example/unitconv/docs/records/slices/001-add-length-units/gates.md) before any code exists: each gate is a command and a decisive expected result, with an empty EVIDENCE column.

**Build.** A builder works on its own branch, writes a failing test, then the code, one commit per green step. You should see commits such as `001 convert: exact factors, round trips, unknown unit refused (tests first)` and, at the end, the full verification command from AGENTS.md passing.

**Review.** Reviewers, one per review lane, each seed at least six defects in a scratch copy and write `docs/records/reviews/001-add-length-units-<review-lane>.md` with one `VERDICT:` line. In the example the correctness reviewer blocked: a deleted not-a-number check survived every test. One fix round added the missing test and a second review approved ([round 1](example/unitconv/docs/records/reviews/001-add-length-units-correctness.md), [round 2](example/unitconv/docs/records/reviews/001-add-length-units-correctness-r2.md)).

**Gates.** The stamps in the EVIDENCE column are written only by gate-check. The orchestrator runs it at the end of the build; to run it yourself, use the copy the scaffold placed in `.mandate/`, from the slice's worktree (the ledger is committed there, not on `main`; from elsewhere, pass the ledger's path inside the worktree). It needs Bun, git and bash, a committed ledger and a clean tree:

```sh
cd ../unitconv-001
bun .mandate/gate-check.mjs docs/slices/001-add-length-units/gates.md
```

```text
gate-check: G1 met
...
gate-check: G6 met
gate-check: 6/6 met at 6fa2621
```

Each stamp in the EVIDENCE column now holds the commit, the time and the exit code, as in the example's ledger. The Stop hook reads these stamps and refuses to let the agent finish its response on this slice branch while a gate is unmet; [SECURITY.md](../SECURITY.md) gives its full account.

**Ship.** Type `ship it`. Before a deploy, migration, paid run or publication, the challenger must return PROCEED.

- *With a GitHub remote and `gh`:* the orchestrator opens the pull request and merges only when `gh pr checks` lists every required check (`build` and `mandate-check`) as passed on the exact head commit.
- *Without a remote:* the orchestrator cannot see CI, so it does not merge. Run the full verification command from AGENTS.md yourself, then merge locally as the example did (the output below is from a slice branch holding one commit; yours lists the slice's files):

```sh
git switch main
git merge --squash slice/001-add-length-units
git commit -m "001 add-length-units (squash of slice/001-add-length-units)"
```

```text
Switched to branch 'main'
Updating ad3a0ee..e23c3db
Fast-forward
Squash commit -- not updating HEAD
 docs/slices/001-add-length-units/brief.md | 1 +
 1 file changed, 1 insertion(+)
[main cb6b809] 001 add-length-units (squash of slice/001-add-length-units)
 1 file changed, 1 insertion(+)
```

Without CI nothing checks the merge on a clean machine: the `build` and `mandate-check` jobs do not run, and no branch protection holds the default branch.

**Close.** The bookkeeper moves the slice folder to docs/records/slices/, rewrites STATE.md, the roadmap and CHANGELOG.md, appends the measurements, writes the verified line last, and lands all of it through its own pull request (or a local merge, as above). Afterwards mandate-check reports 0 FAIL. The `cold-start` skill tests the result: two fresh agents, on two model tiers, given only the read-first chain, must each say what is done, next and blocked, what waits on you, and the open slice's next step. The example shows the [closed STATE.md](example/unitconv/STATE.md).

At the close the bookkeeper also runs the generators: gen-decision-index and gen-roster, which write the decision index and the role list in docs/README.md, and gen-schema and gen-code-map where the profile and flags call for them. Each generator has a `--check` mode that writes nothing and exits 1 when the committed output differs from a fresh run (gen-code-map compares only the part above its activity section); no CI job runs it yet, so run it yourself, for example `bun ../mandate/scripts/gen-decision-index.ts . --check`.

## 5. Adopting an existing repository

An existing repository is migrated, never scaffolded over: no file it holds is replaced by a template. Adopt one repository at a time, never two in parallel: minimal repositories first, then standard, then full; among the standard repositories, the one with the least ongoing work first; and a repository with pending deploys waits until they are done. HARNESS.md §12 sets this order and gives thirteen steps, each ending at a gate:

1. Freeze (step 1): open one migration slice, `docs/slices/<id>-adopt-mandate/`, with the gates in `templates/docs/slices/_migration/gates.md`; no other slice is open.
2. Inventory (step 2): the planner lists every tracked file with its fate (keep, move, merge or retire), and rule M1 checks the list against the tree; `bun ../mandate/scripts/check-disposition.ts . <plan.md>` runs it.
3. Rehome rules (step 3): every rule that lives only in a handover note, CLAUDE.md or a risk register becomes an AGENTS.md section 6 line with a lesson, before anything is archived.
4. Canonical files (step 4): add the files from templates/ and write STATE.md from the live code and CI, never from a handover. The scaffold, run with `--slice adopt-mandate` inside the migration slice, adds the files and is not scaffolding over the repository, because it writes only the files that are missing and never puts a template over one that exists. The existing files it changes are these, each reported as `updated`: `.github/workflows/ci.yml`, to which it appends the `mandate-check` job; docs/README.md, whose generated blocks it rewrites; at Full, docs/architecture/code-map.md, which it rewrites whole from the code; and with a database, docs/architecture/schema.md, which it rewrites whole from the schema. It also writes the settings file and the CI job of items 6 and 7 where they are missing, and an unfilled docs/slices/001-adopt-mandate/brief.md, which you delete when the migration slice has another id.
5. Moves and generators (steps 5 and 6): move documents word for word to their canonical paths until rule H2 reports no dead link, then run the generators.
6. Agents and settings (steps 7 and 8): enable the plugin, delete local copies of shared roles and skills, and add to `.claude/settings.json` every rule of the template it lacks.
7. CI, cold start, close (steps 9 to 13): add the `mandate-check` job and protect the default branch on it, run the cold-start test, reconcile any issue tracker, close and archive, and turn every finding into a lesson, template change, fix or decision.

A minimal repository runs steps 2, 3, 4, 9, 10, 12 and 13.

## 6. Upgrading

Mandate reaches a project in three copies, which can be at different versions: the plugin in Claude Code (roles, skills and hooks), your clone of this repository (the scaffold), and the four files in the project's `.mandate/` folder (the lint, which CI runs, the gate script and the rules page, with their VERSION). When `.mandate/VERSION` is older than the plugin, the version notice tells the agent as a Claude Code session starts, and the agent tells you. To move a project to a new release:

1. Update the plugin, then restart Claude Code: `claude plugin marketplace update mandate`, then `claude plugin update mandate@mandate`.
2. Bring your clone to the release's tag: `git -C ../mandate fetch --tags`, then `git -C ../mandate checkout v0.2.0` (the tag of the release you move to). Your clone stays on the tag until you run `git -C ../mandate switch main`.
3. In the project, on a new branch, copy the four files together: `cp ../mandate/dist/mandate-check.mjs ../mandate/dist/gate-check.mjs ../mandate/dist/RULES.md ../mandate/dist/VERSION .mandate/`
4. Set the new version in the AGENTS.md header and on the declaration line of docs/README.md, in the same commit (a Minimal project has only the header).
5. Make each change the release's "Adopters must" list in [CHANGELOG.md](../CHANGELOG.md) names.
6. Run `bun .mandate/mandate-check.mjs .` until it reports 0 FAIL, and open one pull request with all of it.

The new files can report rows the old ones did not. Moving to 0.2.0, rule S2 fails each retired file kept directly under docs/, rule S4 warns once for each file under docs/records/ whose header names a layer other than records, rule A4 warns for each local agent that is not declared, and rule H10 warns once for each file that still holds a template placeholder; in the three projects that had adopted Mandate before this release, that was from 11 to 169 S4 warnings each, from 3 to 9 A4 warnings each, one H10 warning in one of them, and in another two S2 failures. The "Adopters must" list says what to do with each: the failures block the pull request, and the warnings can be cleared in later work. A retired file that other documents still link to is work of its own: what it says moves to its canonical file before it is archived.

Running the scaffold again does not upgrade a project: it keeps every file that exists, `.mandate/` included, except the generated files section 5 names (docs/README.md's generated blocks, the code map at Full and the schema page with a database), which its generators bring up to date.
