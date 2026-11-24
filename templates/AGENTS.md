# AGENTS.md — <project>
<!-- mandate: <version> · profile: minimal|standard|full · ui: yes|no · db: yes|no · verified: YYYY-MM-DD -->
<!-- Budget 150 lines. Eight numbered sections plus this header line, this order. Concrete commands and paths; no aspirations; no Claude-only features (those go in CLAUDE.md or .claude/rules/). -->

## 1. What this is
<Up to five lines: the product, for whom, what is live today.>

## 2. Stack and commands
- Runtime and package manager: <e.g. Bun 1.x, TypeScript ESM>
- Install: `<cmd>` · Dev: `<cmd>` · Test: `<cmd>` · Typecheck: `<cmd>` · Build: `<cmd>`
- Full verification: `<one command that exits 0 when everything passes>`

## 3. Read first, in this order (nothing else unless a brief or section 7 cites it)
1. STATE.md — what is done, next, blocked
2. docs/README.md — where every fact lives (Standard profile and up; Minimal: skip)
3. The current slice's `docs/slices/<id>-<slug>/brief.md`

## 4. Boundaries
- Never: <deploy · push to main · read .env* or other secrets · call paid services · force-push, reset --hard, rm -rf>
- Generated, do not edit by hand: `<paths>`
- Stay inside the task named in the brief. Report a needed scope change; do not make it.

## 5. Where facts live
- Current state: STATE.md · Owner items: <STATE.md §Owner items | docs/OWNER-QUEUE.md> · Direction: docs/roadmap.md
- Decisions: docs/decisions/ · Lessons: docs/lessons.md · Architecture: docs/architecture/overview.md · Design: DESIGN.md
- Records (not reading): docs/records/

## 6. Working rules
<Up to 25 one-line rules that have cost this project something. Standard profile and up: each ends with (lesson L-NN) or (decision 00NN). Minimal: a plain rule is enough.>

## 7. How work is done here
- Profile: <minimal|standard|full>. Workflow declaration: docs/workflow.md (Standard and up).
- Mandate's rules in one page: `.mandate/RULES.md`, of the same version as the lint. Read it before your first piece of work unless Mandate's plugin is loaded in your tool.
- Merge only through a pull request whose CI passed on that exact commit.
- Done means: the full verification command exits 0 at the final commit, and STATE.md is updated.

## 8. Repo map
<Top-level folders, one line each; name the busiest files.>
