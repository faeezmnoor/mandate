# AGENTS.md — <project>
<!-- mandate: 0.8.0 · profile: minimal · verified: 2026-10-06 -->
<!-- Budget 150 lines. Nine sections, this order. Concrete commands and paths; no aspirations; no Claude-only features (those go in CLAUDE.md or .claude/rules/). -->

## 1. What this is
<Up to five lines: the product, for whom, what is live today.>

## 2. Stack and commands
- Runtime and package manager: <e.g. Bun 1.x, TypeScript ESM>
- Install: `<cmd>` · Dev: `<cmd>` · Test: `<cmd>` · Typecheck: `<cmd>` · Build: `<cmd>`
- Full verification (the gate for "done"): `<one command that exits 0 when everything passes>`

- extra command 0
- extra command 1
- extra command 2
- extra command 3
- extra command 4
- extra command 5
- extra command 6
- extra command 7
- extra command 8
- extra command 9
- extra command 10
- extra command 11
- extra command 12
- extra command 13

## 3. Read first, in this order (nothing else unless a brief cites it)
1. STATE.md — what is done, next, blocked
2. docs/README.md — where every fact lives (Standard profile and up)
3. The current slice's docs/slices/<id>/brief.md

## 4. Boundaries
- Never: <deploy · push to main · read .env* or other secrets · call paid services · force-push, reset --hard, rm -rf>
- Generated, do not edit by hand: <paths>
- Stay inside the task named in the brief. Report a needed scope change; do not make it.

## 5. Where facts live
- Current state: STATE.md · Owner items: <STATE.md §Owner items | docs/OWNER-QUEUE.md> · Direction: docs/roadmap.md
- Decisions: docs/decisions/ · Lessons: docs/lessons.md · Architecture: docs/architecture/overview.md · Design: DESIGN.md
- Records (not reading): docs/records/

## 6. Working rules
<Up to 25 one-line rules that have cost this project something. Each ends with a link: (lesson L-NN) or (decision 00NN).>

## 7. How work is done here
- Profile: minimal. Workflow declaration: docs/workflow.md (Standard and up).
- Merge only through a pull request whose CI passed on that exact commit.
- Done means: the full verification command exits 0 at the final commit, and STATE.md is updated.

## 8. Repo map
<Top-level folders, one line each; name the busiest files.>
