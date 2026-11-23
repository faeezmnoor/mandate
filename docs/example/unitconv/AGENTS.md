# AGENTS.md — unitconv
<!-- mandate: 0.1.0 · profile: standard · ui: no · db: no · verified: 2026-11-23 -->

## 1. What this is
A command-line length converter (metres, kilometres, miles, feet) kept as Mandate's worked example. Nothing is deployed; the code runs locally under Bun.

## 2. Stack and commands
- Runtime and package manager: TypeScript on Bun, no dependencies
- Install: none (no dependencies) · Run: `bun src/cli.ts <value> <from> <to>` · Test: `bun test` · Typecheck: none yet · Build: none (Bun runs TypeScript directly)
- Full verification (the gate for "done"): `bun test && bun .mandate/mandate-check.mjs .`

## 3. Read first, in this order (nothing else unless a brief cites it)
1. STATE.md — what is done, next, blocked
2. docs/README.md — where every fact lives
3. The current slice's `docs/slices/<id>-<slug>/brief.md`

## 4. Boundaries
- Never: push to main directly · read .env* or other secrets · force-push, reset --hard, rm -rf, `git add -A`
- Generated, do not edit by hand: .mandate/ (copied from the Mandate plugin); the decision index and roster blocks in docs/README.md; EVIDENCE stamps in any gates.md
- Stay inside the task named in the brief. Report a needed scope change; do not make it.

## 5. Where facts live
- Current state: STATE.md · Owner items: docs/OWNER-QUEUE.md · Direction: docs/roadmap.md
- Decisions: docs/decisions/ · Lessons: docs/lessons.md · Architecture: docs/architecture/overview.md
- Records (not reading): docs/records/

## 6. Working rules
- None yet: a rule is added here only with the lesson or decision that produced it.

## 7. How work is done here
- Profile: standard. Workflow declaration: docs/workflow.md.
- Merge only through a pull request whose CI passed on that exact commit.
- Done means: the full verification command exits 0 at the final commit, and STATE.md is updated.

## 8. Repo map
- src/ — the converter and its command-line entry · docs/ — state, decisions, slices, records · .mandate/ — the copied mandate-check · .github/workflows/ — CI
