---
name: new-project
description: "Starts a new repository that uses Mandate, before its first commit: five answers (profile, name, UI, DB, visibility), the scaffold script, AGENTS.md and STATE.md, the first pull request, branch protection and the cold-start test. Use for 'start a new project', 'new repo' or 'set up a project'. Not for a repository that already has code or has adopted Mandate; that is a migration slice (HARNESS.md §12)."
---
# new-project

Implements: T8.5, T8.4 (FOUNDATIONS.md).

The kickoff of HARNESS.md §4 as one run. The script does the copying and the lint; this skill does the asking, the filling and the first commit. Never scaffold over an existing project (step 0).

## Triggers
- The owner's user instructions say: run `new-project` before the first commit of every new repository, and treat a repository with no AGENTS.md or `.mandate/` as not adopted.
- The dispatch guard (PreToolUse Agent) refuses an agent dispatch without a tier line or, unless it is read-only, without a filled slice brief, so a session that skips this skill is stopped at its first dispatch.

## Steps
0. **Look first.** Run `git status`, `ls -a` and `git log --oneline | head`. Empty folder or only a README or licence: continue. AGENTS.md or `.mandate/` present: the repository is adopted; read AGENTS.md and stop. Code and history but no standard: say "not adopted, this is a migration" and point at HARNESS.md §12 (a slice `docs/slices/<id>-adopt-mandate/` with a planner at Standard and Full); stop. Do not scaffold over it.
1. **Five answers.** Ask for what the owner has not said, one question at a time, with a recommendation: profile, project name, UI (yes or no), DB (yes or no), visibility (public or private). Recommend the profile by size: **Minimal** for a single-purpose tool or site; **Standard** for a product with a backend; **Full** for a mobile or web app with releases, design and data (at every profile a release waits for the owner's approval). Also ask for a one-line stack and a one-line "what this is, for whom". Rules for a public repository: references/answers.md.
2. **Scaffold.** From the plugin's folder, `${CLAUDE_PLUGIN_ROOT}`:
   `bun ${CLAUDE_PLUGIN_ROOT}/scripts/scaffold.ts <target> --profile <t> --name <name> --ui <yes|no> --db <yes|no> --visibility <public|private> --stack "<one line>"`
   Add `--slice <slug>` to name slice 001 (default `first-slice`). With `--stack` the owner's answer becomes decision 0001, accepted and ruled by the owner; without it 0001 stays proposed and waits on that answer. It never puts a template over an existing file, which prints `kept`; an existing file it changes (a ci.yml it appends its job to, or a file its generators rewrite) prints `updated`. Read the lint summary it prints; a FAIL on an empty folder is a template defect: stop and report it (references/after-scaffold.md).
3. **Fill the entry file.** AGENTS.md §1 (what this is, up to five lines) and §2 (runtime, install, dev, test, typecheck, build, and the one full verification command) from the owner's answers; §4 boundaries; §8 repo map. README.md's first paragraph. Docs/workflow.md's full verification command and owner-names (Standard and up; none in a public repository's committed text). Facts only; no invented commands: a command that does not exist yet is written as "none yet" with the slice that adds it.
4. **Git.** `git init -b main` if there is no repository. Add LICENSE if the owner has chosen one (public repositories need one; ask, never pick). Commit the scaffold on main as the first commit, with a plain message: branch protection can name a check only after it has run (step 7), and every later change goes through a pull request, except step 5's STATE.md commit, the second and last commit made directly on main.
5. **STATE.md.** Write Now and Next from the answers. The verified line is written last: after the first commit, `verified: <date> at <sha> by <evidence>` where sha is `git merge-base origin/<default> HEAD` once a remote exists, else the first commit's sha (the definition: HARNESS.md §6). Commit that as its own commit; re-run the lint.
6. **Remote and first CI run.** If a remote exists: push main (the settings ask the owner first), and wait for CI on that commit before step 7. No remote: say so; do not create one without the owner's word.
7. **Branch protection.** When `gh` is authenticated and the repository is on GitHub, require the jobs' display names `mandate-check` and `build` on the default branch (protection contexts are the jobs' display names, HARNESS.md §12 step 9; command in references/after-scaffold.md). Read the first run's job names before protecting. When `gh` cannot, list it as an owner item with the exact command.
8. **Cold-start.** Run the cold-start skill and record the result in STATE.md. Report: files created, lint summary, the first CI run's result, what the owner still has to do (LICENSE, CI build job adapted to the stack, secrets, protection).

## Rules
- One question per message; the owner's answer decides; each question carries a recommended answer.
- The CI template's build job runs the full verification command from AGENTS.md section 2 (and passes with a notice while none is declared); lint-report is a placeholder. Replace both with the project's real build and lint before the first pull request, and protect only jobs that exist.
- No owner name, home path, e-mail address or phone number in a committed file. Templates use placeholders; fill them from the project, not the person.
- Never edit the files of the owner's Claude Code configuration folder; the pointer lines the owner pastes live in templates/user-claude-md-snippet.md.
- A profile changes only by a decision record (HARNESS.md §3), so choose it deliberately.

## Report
Fixed six lines under 300 words: Verdict · Commits · Lint summary · Files kept or created · Decisions I made (verified/inferred) · Needs the owner.
