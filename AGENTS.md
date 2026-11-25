# AGENTS.md — mandate
<!-- mandate: 0.1.0 · profile: standard · ui: no · db: no · verified: 2026-11-23 -->

## 1. What this is
Mandate is a plugin for Claude Code that gives every project built with AI coding agents the same structure; README.md opens with its full description.
FOUNDATIONS.md and HARNESS.md are the text of record; templates/ holds every canonical file an adopting repository starts from; agents/, skills/, hooks/ and scripts/ are the plugin (shared roles and skills, the lint `mandate-check`, gate-check, generators, scaffold). This is version 0.1.0 (VERSION; CHANGELOG.md lists what it holds).

## 2. Stack and commands
- Runtime: Bun (TypeScript, no dependencies beyond Bun; guard scripts in bash with jq)
- Test: `bun test scripts/` · Lint this repo: `bun run scripts/mandate-check.ts .` · Build the lint bundle: `bun run scripts/build-lint-bundle.ts`
- Full verification: `bun test scripts/ && bun run scripts/mandate-check.ts .`

## 3. Read first, in this order (nothing else unless a brief cites it)
1. STATE.md — what is done, next, blocked
2. docs/README.md — where every fact lives
3. The brief of the current slice, kept outside this repository with the reviews and measurements (decision 0005); an outside contributor works from an issue and the decision record it cites (CONTRIBUTING.md)

## 4. Boundaries
- Never: push to main directly (pull requests only, CI green on the exact head) · force-push, reset --hard, rm -rf, `git add -A` · edit an accepted decision record (supersede it) · put a private person's name (credited authors in CREDITS.md excepted), a home path or a private project's name in any file
- Generated, do not edit by hand: dist/ (scripts/build-lint-bundle.ts); the decision index and the role list in docs/README.md; EVIDENCE stamps in any gates.md
- Stay inside the slice named in the brief. Report a needed scope change; do not make it.

## 5. Where facts live
- Current state: STATE.md · Owner items: docs/OWNER-QUEUE.md · Direction: docs/roadmap.md
- The rules: FOUNDATIONS.md, HARNESS.md · Lint rule detail: scripts/README-lint.md · Decisions: docs/decisions/ · Models per tier: docs/workflow-models.md
- Contributing: CONTRIBUTING.md · Security reports: SECURITY.md · Credits and notices: CREDITS.md · Adopter guide: docs/quick-start.md
- A project's anatomy, who reads what: docs/anatomy.md · Claude Code, other tools and newer models: docs/claude-code-and-models.md
- Records (not reading): docs/records/

## 6. Working rules
- Every lint check ships with a committed fixture it must FAIL on (a warning-only rule: WARN on); a check without one is not merged (HARNESS.md §11).
- Every script and test file under scripts/ is at most 300 lines; helpers go in scripts/lib/ (scripts/size.test.ts enforces it).
- A slice's gates.md is written before code; only scripts/gate-check.ts writes EVIDENCE (skills/gates).
- Reviews are written by an agent that did not build the slice, with one VERDICT line (skills/review).
- VERSION, dist/VERSION and both files in .claude-plugin/ move together; CI fails otherwise (skills/bookkeeping).

## 7. How work is done here
- Profile: standard. Workflow declaration: docs/workflow.md.
- Merge only through a pull request whose CI passed on that exact commit; squash merge.
- Done means: the full verification command exits 0 at the final commit, and STATE.md is updated.

## 8. Repo map
- FOUNDATIONS.md, HARNESS.md, VERSION, CHANGELOG.md, LICENSE, CREDITS.md, CONTRIBUTING.md, SECURITY.md · templates/ (canonical files) · agents/ skills/ hooks/ .claude-plugin/ (the plugin) · scripts/ (lint, guard scripts, gate-check, generators, scaffold; scripts/lib/ helpers; scripts/fixtures/ failing and passing fixtures) · dist/ (the vendorable lint bundle) · docs/ (state, decisions, models table; docs/example/unitconv, a worked example that is its own root under `examples:` in docs/workflow.md) · .github/workflows/ci.yml
