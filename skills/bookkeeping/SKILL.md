---
name: bookkeeping
description: "Runs the records work at INTAKE and CLOSE in a repository that uses Mandate: STATE.md, docs/OWNER-QUEUE.md, docs/roadmap.md, CHANGELOG.md, the inbox drain, the generators, mandate-check, moving the slice folder to the records, removing the worktree and updating the optional issue tracker. Use for 'close the slice', 'update the records' or 'update STATE'; the bookkeeper (tier C) runs it, or the single session at the Minimal profile. Not for writing a handover."
---
# bookkeeping

Implements: T6.1, T6.2, T6.3 (FOUNDATIONS.md).

This file is the single source of truth for the CLOSE order; every other file points here. The rule behind each step is in HARNESS.md §6, §7 and §11.

## At INTAKE
Dispatched after the orchestrator has committed the slice's brief on `slice/<id>-<slug>` in the slice's worktree. Working in that worktree, the bookkeeper commits the roadmap Now row on the slice branch (the default branch takes no direct commit); the row reaches the default branch with the slice's pull request, and CLOSE moves it out. Between the two, an open slice shows as its branch and pull request. Where docs/workflow.md names an issue tracker, link the issue the orchestrator created.

## At CLOSE (after the slice's pull request merges), in this order
At the Minimal profile only steps 1, 3, 10, 11, 12 and 13 apply, on `close/<slug>` (step 13 where a worktree was used): there is no inbox, measurements file, owner queue, roadmap, CHANGELOG or slice folder, and STATE.md holds the owner items.
1. Branch: `git switch -c close/<id>-<slug> origin/<default>` (Minimal: `close/<slug>`; CLOSE never pushes to the default branch directly).
2. Drain docs/inbox.md first of all edits: each item to a slice, a lesson (docs/lessons.md with its rule), a decision, the owner queue or the archive; it is empty on the CLOSE commit (lint ST6 reads it).
3. STATE.md: Now, Next, Blocked, Direction, Owner items (Minimal: the items; Standard and Full, one line: `<n>` open in docs/OWNER-QUEUE.md with the most urgent item's id and title, or "none open in docs/OWNER-QUEUE.md"; written after step 5), Measurements. Measurements come from notes.md "Dispatch costs" (Minimal: the pull request description) and the figures the orchestrator reports at CLOSE (tokens per role, fix rounds, owner minutes); if none were given, write "not recorded". Keep the rows HARNESS.md §6 allows (seven slices; section budget 10 lines); fold older rows into one line that cites the slice notes.
4. Append one row per role to docs/records/measurements.csv (from "Dispatch costs"; columns from templates/docs/records/measurements.csv).
5. docs/OWNER-QUEUE.md: add the items the slice raised; delete rows that were ruled, after confirming the decision record exists.
6. docs/roadmap.md: move the slice out of Now; at most 30 lines.
7. CHANGELOG.md: one entry from the pull request, newest first (or the generator).
8. Generators, from the plugin's folder: `bun ${CLAUDE_PLUGIN_ROOT}/scripts/gen-schema.ts <project>` and `gen-code-map.ts` when the project has them, `gen-decision-index.ts` and `gen-roster.ts` (write mode; `--check` verifies).
9. Set the brief's line to `Status: CLOSED`, move `docs/slices/<id>-<slug>/` to docs/records/slices/, and set each moved file's header to `layer: records · status: record`; change nothing else.
10. Verified line, written last, by the one definition in HARNESS.md §6 (`git merge-base origin/<default> HEAD`, never the branch head).
11. Lint on this commit, before pushing: `bun .mandate/mandate-check.mjs .` in a project (`bun run scripts/mandate-check.ts .` in the Mandate repository); 0 FAIL.
12. Push `close/<id>-<slug>`, open its pull request, merge only when CI is green on that exact head.
13. Remove the slice's worktree with `git worktree remove <path>` (never `--force`); a worktree holding uncommitted work is listed in STATE.md Blocked instead.
14. The issue tracker docs/workflow.md names, if any: slice issue state; owner-queue rows as issues assigned to the owner; a PR link comment; on conflict the repo wins and the tracker is fixed.

## Mirror
Only if docs/workflow.md names a human-readable mirror for this project; a convenience copy, never a source. Never write to a project-management mirror.

## Release bump (the Mandate repository only)
VERSION, dist/VERSION, .claude-plugin/plugin.json and .claude-plugin/marketplace.json move together; CI's "Every version file agrees with VERSION" step fails otherwise (it also reads the first CHANGELOG heading and the docs/README.md declaration).
