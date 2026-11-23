<!-- layer: knowledge · status: living (changes only by decision) · verified: 2026-11-22 · budget: 200 lines -->
# Product brief — mandate

## Who it is for
A developer who directs coding agents in Claude Code across several repositories, has Bun and git installed, and wants each repository's state, rules and evidence of done kept in files an agent reads, not in chat. Not for teams that do not use coding agents, or for runtimes other than Claude Code (FOUNDATIONS.md §1).

## The job and the promise
Mandate is a harness for Claude Code: the instructions, subagents, skills, hooks and checks that surround the agent, and the written rules they enforce. It is for one person who directs coding agents across several repositories and does not review their code line by line.

The job: start or adopt a repository so that any fresh agent session can pick up the work, build it to a stated standard and prove it is done. The promise: one set of rules, one plugin and one lint across every repository, with the requirement behind each rule written down.

## How it earns its keep
Free and open source under the MIT licence. It works when an adopting repository reaches 0 FAIL on the lint and a fresh session answers what is live, what is next and what waits on the owner from the files alone.

## Non-goals
- A hosted service — the rules live in each repository and the plugin runs locally.
- Runtimes other than Claude Code — the hooks and agent formats are Claude Code's.

## Constraints
- No dependencies beyond Bun; the vendored lint is one file.
- No private detail of any project in this repository.

## Success measures
| Measure | Now | Target |
| --- | --- | --- |
| Own tests and lint | pass, 0 FAIL | pass, 0 FAIL on every merge |
| A scaffolded repository's lint | 0 FAIL | 0 FAIL |

## Glossary
- Every term is defined once, in FOUNDATIONS.md §2.
