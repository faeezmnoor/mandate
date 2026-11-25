<!-- layer: knowledge · status: living · verified: 2026-11-25 -->
# The settings file: what it stops, and what it does not

Every project Mandate's scaffold starts gets a file, `.claude/settings.json`, which Claude Code reads when a session
starts in the project's folder. It holds two lists of rules.

## The two lists
**Never (`deny`).** What no agent does in any project. Claude Code refuses each, in every mode:
- overwriting work already on the server with a forced push (`--force`, `-f`, `-uf`, `--force-with-lease`, a `+` before a branch, `--mirror`);
- skipping the project's checks on a commit or a push (`--no-verify` anywhere in a git command, or `git commit -n`);
- merging a pull request past its required checks (`gh pr merge --admin`);
- deleting a repository, changing who can see one, or creating a public one (`gh repo delete`, `gh repo edit --visibility`, `gh repo create --public` or its other name `gh repo new --public`); the visibility rule also stops a repository being made private;
- an agent changing this file or `.claude/settings.local.json` with Claude Code's editing tools.

A refused command does not run. Mandate's rules tell the agent not to write it another way but to stop that action and
tell you what was refused; nothing checks that it does.

**Ask first (`ask`).** The release actions. Claude Code stops and asks you before each one runs:
- pushing to the default branch, pushing every branch at once (`--all`), or pushing tags;
- publishing a package (npm, pnpm, yarn, bun, deno, cargo, uv, poetry, twine, gem);
- creating, changing or deleting a GitHub release or its files;
- a `gh api` call that names a method that writes (`-X` or `--method` with POST, PUT, PATCH or DELETE), because such a
  call can also merge, delete or change who can see the repository. A call that only reads does not ask.

## When a prompt appears
Approve a release prompt only when the challenger, the agent that checks the state before an irreversible action, has
answered PROCEED for that action, at that commit, and written that answer in the notes of the work in hand. The prompt
shows the command: compare it with the one the challenger checked. A prompt waits until you answer it, so with no one at
the keyboard the work stops there. A prompt raised by a subagent (an agent the session starts for one task) appears in
the session you are working in. A message from an agent never counts as your approval, and Mandate's rules tell agents
never to change a rule to get past one; the next paragraph says where Claude Code holds that, and where it does not. If
you answer "Yes, and don't ask again", Claude Code itself saves an allow rule in `.claude/settings.local.json`; that is
your choice, not an agent's edit, and an allow rule never lifts a rule of these two lists.

You add each irreversible action of your own, such as a deploy, a data migration or a run billed to a paid account, by
hand: open `.claude/settings.json` in an editor, add `"Bash(<the command> *)"` to the `ask` list, and list the action in
docs/workflow.md. Claude Code refuses an agent's editing tools on this file, but not a shell command (see the next
section).

## What the rules do not catch
A rule matches the text of a command as the agent writes it, and a tool can have more spellings of a command than these
lists name: the same action written another way passes, which is why the rules are a second line. Known gaps:
- a push to the default branch that does not name it: `git push`, or `git push origin HEAD`, while that branch is checked out;
- git called another way: `git -C . push origin main`, `git -c alias.p=push p origin main`, git by its full path, or a command inside `sh -c '…'`;
- a tag pushed by its name alone (`git push origin v1.0`);
- short options grouped in another order (`git push -vf`, `git commit -an`), and `-n` after other options (`git commit -m wip -n`);
- a `gh api` call that writes without naming its method (sending fields with `-f`, `-F` or `--input` makes it a POST), names it in lower case, or sends a GraphQL change;
- a package published by a script (`npm run release`), by a tool not in the list, by npm with an option before a shortened command (`npm -w x pub`, the shortened publish in a workspace), or, for a tool other than npm, pnpm and yarn, with an option before `publish`; and a package withdrawn with `npm unpublish`, which no rule names;
- a shell command, or a program the agent writes and runs (`sed -i …`, `echo … > file`, a script), which can change any file, this one included;
- in a session started in a separate working tree (a second checkout of the repository in another folder), an agent editing the main checkout's `.claude/settings.local.json`: the rule guards only the copy in the session's own folder, so an agent there could add allow rules that let later sessions run commands outside these lists without asking you;
- `gh pr merge` without `--admin` where the default branch is not protected.

The rules can also refuse an ordinary command that holds their text: a commit message holding `--no-veri`, or a push
naming a branch with a `+` or `--m` in it. Rename the branch, or run the command yourself.

And the file does nothing at all:
- in a session started in any other folder, a parent or a subfolder, because Claude Code reads it only from the folder
  the session starts in;
- when Claude Code runs in the cloud in a thread of a Claude project, or in the cloud with several repositories at once;
- in a session started with `--setting-sources user`, an option that makes Claude Code read your settings, not the project's;
- where your organization's managed settings keep only their own rules;
- in a project that already had a settings file: the scaffold keeps that file and prints the rules it lacks, for you
  to add by hand.

A mod is an add-on, a kind of plugin, that you install in Claude Code and that can step into its permission checks. A
mod you installed can approve a call these rules would ask about, and some they would refuse, unless your organization
manages Claude Code's settings or you sign in with a Team or Enterprise account.

## A second line, never a guarantee
The first line is the hooks Mandate's plugin ships, which run only while the plugin is enabled (block-dangerous-git
refuses forced pushes and destructive commands as typed), and the review. Branch protection on the default branch, set
on GitHub, holds whatever command runs, but only for the settings you tick; with none ticked it stops only forced pushes
and deleting the branch. You turn it on: on GitHub, the repository's Settings, then Branches, then "Add classic branch
protection rule" for the default branch. Tick "Require a pull request before merging", which stops a direct push to the
branch; "Require status checks to pass before merging" with the `mandate-check` check and your project's own test check,
which stops a merge while a check fails; and "Do not allow bypassing the above settings", which holds administrators to
both, you included ([GitHub's steps](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)).
From then on your own push to the default branch is refused too: every change, yours and the agents', goes through a
pull request. If you work alone, see that "Require approvals" under the first setting is not ticked, since GitHub does
not let you approve your own pull request and nothing would merge; under the second, also tick "Require branches to be
up to date before merging". GitHub lets you choose a check only once it has passed in the repository in the past seven
days, so choose the checks after they have passed once. Branch protection does not cover tags, releases, packages or the
repository's own settings. A private repository on a free GitHub plan cannot be protected. These rules catch the usual
way an agent writes a command; they do not make a mistake impossible. Never rely on them alone.

## What each permission mode does to them
| Mode | Never (`deny`) | Ask first (`ask`) |
| --- | --- | --- |
| Manual (`default`), `acceptEdits`, `plan` | refused | you are asked |
| `auto` | refused | you are asked |
| `bypassPermissions` | refused | you are asked |
| `dontAsk` | refused | refused: no one is asked |
| `claude -p`, a run with no one watching | refused | refused, unless the run names a tool that answers prompts |

A release refused in a mode that never prompts does not run: run it again in a session where you can answer the prompt.

## Your default branch
The scaffold writes your default branch's name into the five push rules that name it, and prints it. A name with
characters other than letters, digits, `.`, `_`, `/` and `-` is not written: the rules name `main`, and the scaffold
says so. If you copy the file by hand, or your branch is not `main`, change `main` in those five rules.

Source, read 2026-11-25: Claude Code's documentation (code.claude.com/docs/en) and GitHub's on protected branches.
