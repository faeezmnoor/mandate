<!-- layer: knowledge · status: living (by decision) · verified: 2026-10-06 · budget: 120 lines -->
# Workflow — <project>

Profile: standard. The generic contract (stages, roles, review, gates, model tiers) is Mandate; this file declares only what is specific here.

## Roster
- Shared roles enabled: planner, builder, reviewer, challenger, qa, designer, debugger, bookkeeper, search
- Specialists (.claude/agents/): <name — job>
- Overrides (.claude/agents/, ≤ 40 lines each): abc-builder — runs the project's build steps
- local-overrides: [abc-builder]
- specialists: [release-qa, fact-checker]

## Project facts shared agents read
- Full verification command: `<cmd>`  · Runtime checks: <Playwright | Maestro | …>  · Viewports: <360×800, 1440×900>
- Navigation paths (changes require flows.md): `src/app/**`
- User-facing string paths (literals must resolve to words.md): `src/**/*.tsx`
- References file for shared skills: docs/workflow-references.md

## Project stages and gates
- <G-name>: <what it checks, who runs it, evidence>

## Tracking
- Issue tracker: <none | name and project key> · Mirror: <none | human-readable mirror of docs/product/brief.md, owner's choice>
