# AGENTS.md — filled
<!-- mandate: 0.8.0 · profile: standard · ui: no · db: yes · verified: 2026-10-06 -->
<!-- Budget 150 lines. Nine sections, this order. Concrete commands and paths; no aspirations; no Claude-only features (those go in CLAUDE.md or .claude/rules/). -->

## 1. What this is
filled

## 2. Stack and commands
- Runtime and package manager: filled
- Install: `filled` · Dev: `filled` · Test: `filled` · Typecheck: `filled` · Build: `filled`
- Full verification (the gate for "done"): `filled`

## 3. Read first, in this order (nothing else unless a brief cites it)
1. STATE.md — what is done, next, blocked
2. docs/README.md — where every fact lives (Standard profile and up)
3. The current slice's docs/slices/<id>/brief.md

## 4. Boundaries
- Never: filled
- Generated, do not edit by hand: filled
- Stay inside the task named in the brief. Report a needed scope change; do not make it.

## 5. Where facts live
- Current state: STATE.md · Owner items: filled · Direction: docs/roadmap.md
- Decisions: docs/decisions/ · Lessons: docs/lessons.md · Architecture: docs/architecture/overview.md · Design: DESIGN.md
- Records (not reading): docs/records/

## 6. Working rules
<Up to 25 one-line rules that have cost this project something. Each ends with a link: (lesson L-NN) or (decision 00NN).>

## 7. How work is done here
- Profile: standard. Workflow declaration: docs/workflow.md (Standard and up).
- Merge only through a pull request whose CI passed on that exact commit.
- Done means: the full verification command exits 0 at the final commit, and STATE.md is updated.

## 8. Repo map
filled
