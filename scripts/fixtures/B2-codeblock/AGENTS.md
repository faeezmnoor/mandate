# AGENTS.md — <project>
<!-- mandate: 0.8.0 · profile: minimal · ui: no · db: no · verified: 2026-10-06 -->
<!-- Budget 150 lines. Nine sections, this order. Concrete commands and paths; no aspirations; no Claude-only features (those go in CLAUDE.md or .claude/rules/). -->

## 1. What this is
<Up to five lines: the product, for whom, what is live today.>

## 2. Stack and commands
- Runtime and package manager: <e.g. Bun 1.x, TypeScript ESM>
- Install: `<cmd>` · Dev: `<cmd>` · Test: `<cmd>` · Typecheck: `<cmd>` · Build: `<cmd>`
- Full verification (the gate for "done"): `<one command that exits 0 when everything passes>`

```bash
# install
cmd-1
cmd-2
cmd-3
cmd-4
cmd-5
cmd-6
cmd-7
cmd-8
cmd-9
cmd-10
cmd-11
cmd-12
cmd-13
cmd-14
cmd-15
cmd-16
cmd-17
cmd-18
cmd-19
cmd-20
cmd-21
cmd-22
cmd-23
cmd-24
cmd-25
cmd-26
cmd-27
cmd-28
cmd-29
cmd-30
```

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
