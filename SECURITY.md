<!-- layer: knowledge · status: living · verified: 2026-11-23 -->
# Security

## Supported versions

Until a release is tagged, reports are taken against the main branch; afterwards, against the latest release.

## Reporting a vulnerability

Report a vulnerability privately through GitHub's private vulnerability reporting on this repository: the [Security tab](https://github.com/faeezmnoor/mandate/security), then "Report a vulnerability". Do not open a public issue for it. Include the version from VERSION, the hook or script involved, and a command or input that reproduces the problem. You will get an acknowledgement in the report's thread; no timescale for a fix is promised.

Examples of what to report: a command that block-dangerous-git, a Claude Code hook that runs before each Bash command in a session, should refuse and lets through in a form it claims to cover, a dispatch the dispatch guard should refuse and passes, a way for gate-check to stamp a gate whose command did not meet its expected result, or a secret-shaped value, e-mail address or declared owner name that the hygiene rules should report and do not.

## What the hooks protect against

The plugin installs three hooks that run inside Claude Code sessions where the plugin is enabled. Each fails closed: a missing jq, a malformed payload or a timeout blocks the action rather than allowing it. The time limit uses `timeout` or `gtimeout` when one is installed and a bash watchdog otherwise.

- **block-dangerous-git** (before every Bash command) refuses force-push and remote deletes, `reset --hard`, recursive forced `rm`, `git add -A` and `git add .`, forced or path checkouts, `restore .`, `clean -f`, `branch -D`, stash drops, forced worktree removal, `update-ref -d` and `find -delete`. It splits the command into words instead of matching text, unwraps common wrappers such as `bash -c`, `xargs`, `env` and `$( )`, and counts an abbreviated long option (`--har`) as the full one.
- **The dispatch guard** (before every subagent dispatch) refuses a dispatch whose prompt does not cite an existing brief under docs/slices/ and a model tier. A read-only dispatch needs no brief: a prompt whose first line is exactly `Brief: none (read-only)`, with a tier, passes when the subagent type is search, Explore, claude-code-guide, mandate:search, mandate:reviewer, mandate:challenger or mandate:qa, or when a `Role:` line names reviewer, challenger, qa or search, whatever the subagent type. It is refused whenever the prompt or the type names the builder, designer or debugger.
- **The Stop hook** (each time the agent finishes responding) checks slice/* and close/* branches and a detached HEAD, and allows every other stop. On a slice branch it refuses the agent's attempt to finish its response when the branch has no merge-base with the default branch, when the slice's docs/slices/<id>/gates.md is missing or has no EVIDENCE column or no gate rows, or while a gate in it is unstamped or stamped at a commit that is not an ancestor of HEAD (for a stamp that gate-check wrote with `--target`, of the HEAD of the repository the ledger's `Target:` line names). It also refuses a `--target` stamp when the ledger has no `Target:` line, or when that line does not name the top level of a git repository whose folder name matches the stamp's. On a close branch it refuses unless STATE.md has a committed change since the merge-base with the default branch. When it can resolve the default branch, it refuses a detached HEAD holding commits that are not on it. A second attempt straight after a refusal is allowed with a warning, so that a gate that cannot be stamped cannot trap the session, and a stop is allowed when the session's folder no longer exists or is not in a git repository. Without jq or git it refuses every stop, on every branch, the second attempt included.

mandate-check adds a second line of defence in CI. Its hygiene rules fail a committed file that holds a home path, a secret-shaped value of a listed format, or a phone number in one of two forms: one national mobile format (01 followed by eight or nine digits, with an optional hyphen or space after the first three digits and before the last four) and the international E.164 form (+ followed by ten to fifteen digits, without spaces). International numbers written with spaces, and every other national format, are not detected. They also fail an e-mail address in every repository, except in a pinned record of a declared-private repository, where it is a warning, and in a public repository a name declared under owner-names in docs/workflow.md. A term from a private deny-list fails only when the check runs with `--deny-list <file>`, which the CI template does not pass.

## What they do not protect against

- **Commands block-dangerous-git cannot read.** Arguments built at run time (`F=--force; git push $F`), command substitutions inside an argument, scripts run by path, text piped into a shell, deletes fed through `git update-ref --stdin`, and code run by an interpreter (`python3 -c`, `node -e` and the like) pass it. A wrapper it does not list is not unwrapped. The full list is in scripts/hooks/README.md.
- **A read-only dispatch that is not read-only.** The guard trusts the `Role:` line: a general-purpose agent dispatched with `Role: search` passes without a brief and can still write files.
- **Anything outside a Claude Code session with the plugin enabled.** The hooks do not run in your own terminal, in other agent tools or in CI.
- **Reading files and reaching the network.** The hooks do not sandbox the agent. "Never read .env" in a repository's AGENTS.md is an instruction to the agent, not a control; use Claude Code's permission settings for that.
- **Untrusted content.** An agent that holds private data, reads untrusted content and can send data out can be steered into leaking it (Simon Willison's "lethal trifecta", credited in CREDITS.md). Mandate does nothing to separate these three.
- **Irreversible actions you have not listed.** Each repository lists its irreversible actions in docs/workflow.md and must deny each one in `.claude/settings.json`; no check yet proves that every listed action is blocked (docs/roadmap.md, T4.1).
- **Secrets in git history.** mandate-check reads the committed files, not their history. A secret found in history is to be rotated; the history is not rewritten (HARNESS.md §12).
- **Every secret format.** The secret-shaped values the hygiene rules recognise are listed in scripts/README-lint.md; a format not listed there is not reported.
