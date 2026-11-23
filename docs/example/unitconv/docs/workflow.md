<!-- layer: knowledge · status: living (by decision) · verified: 2026-11-22 · budget: 120 lines -->
# Workflow — unitconv

Profile: standard. The generic contract (stages, roles, review, gates, model tiers) is Mandate; this file declares only what is specific here.

## Roster
- Shared roles enabled: planner, builder, reviewer, challenger, qa, designer, debugger, bookkeeper, search
- Specialists (.claude/agents/): none
- Overrides (.claude/agents/, ≤ 40 lines each): none
- specialists: []  <!-- local specialist agents; rule A1 never treats a declared specialist as an override -->
- local-overrides: []  <!-- local agents or skills over 40 lines that override a shared one on purpose -->

## Project facts shared agents read
- Full verification command: `bun test && bun .mandate/mandate-check.mjs .`  · Runtime checks: none (command line only)  · Viewports: none
- Gate-check: `bun <plugin>/scripts/gate-check.ts docs/slices/<id>-<slug>/gates.md`, where `<plugin>` is the Mandate plugin's folder

## Project stages and gates
- none beyond Mandate's

## Irreversible actions
Each is blocked by default in .claude/settings.json (permissions) or a hook, and runs only after the challenger returns PROCEED.
- none: nothing is deployed, migrated, billed or published from this repository

## Hygiene
- owner-names: []  <!-- words the lint treats as the owner's name; FAIL in a public repo -->
- public-emails: []  <!-- e-mail addresses that are meant to be public (support, contact); H4 allows these, example.com and [redacted] -->
- public-phones: []  <!-- phone numbers that are meant to be public; H8 allows these and `[redacted phone]` -->
- pinned-records: []  <!-- files outside docs/records/ that may carry `layer: records`; also list each under "Frozen and pinned" in docs/README.md -->
- generated: []  <!-- generated documents that carry a `generated:` header; add `(source: <path>)` to fail when that source is newer than the header commit -->

## Tracking
- Issue tracker: none · Mirror: none
