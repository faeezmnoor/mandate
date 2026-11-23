<!-- layer: knowledge · status: living (by decision) · verified: 2026-11-23 · budget: 120 lines -->
# Workflow — mandate

Profile: standard. The generic contract (stages, roles, review, gates, model tiers) is Mandate itself (HARNESS.md); this file declares only what is specific here.

## Roster
- Shared roles enabled: planner, builder, reviewer, challenger, qa, designer, debugger, bookkeeper, search
- Specialists (.claude/agents/): none
- Overrides (.claude/agents/, ≤ 40 lines each): none

## Project facts shared agents read
- Full verification command: `bun test scripts/ && bun run scripts/mandate-check.ts .` · Runtime checks: none (no user interface) · Viewports: none
- Gate-check: `bun scripts/gate-check.ts docs/slices/<id>-<slug>/gates.md` (this repository's own copy)
- The lint bundle: `bun run scripts/build-lint-bundle.ts` rebuilds dist/; CI fails when the committed bundle differs

## Project stages and gates
- Release: VERSION, dist/VERSION, .claude-plugin/plugin.json and .claude-plugin/marketplace.json carry the same version, and the CHANGELOG's first heading names it (skills/bookkeeping, "Release bump").

## Hygiene
- owner-names: []  <!-- empty on purpose: no person's name belongs in this repository -->
- public-emails: []
- public-phones: []
- pinned-records: []
- generated: []
- examples: [docs/example/unitconv]  <!-- the worked example, a separate repository: mandate-check runs on it as its own root (scripts/README-lint.md, Declared examples) -->

## Tracking
- Issue tracker: none · Mirror: none
