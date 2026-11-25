<!-- layer: knowledge · status: living (by decision) · verified: YYYY-MM-DD · budget: 120 lines -->
# Workflow — <project>

Profile: <minimal|standard|full>. The generic contract (stages, roles, review, gates, model tiers) is Mandate's, stated in one page in `.mandate/RULES.md`; this file declares only what is specific here.

## Roles
- Shared roles enabled: planner, builder, reviewer, challenger, qa, designer, debugger, bookkeeper, search
- Specialists (.claude/agents/): <name — job>
- Overrides (.claude/agents/, ≤ 40 lines each): <name — what differs>
- specialists: [`<name>`]  <!-- local specialist agents; rule A1 never treats a declared specialist as an override -->
- local-overrides: [`<name>`]  <!-- local agents or skills over 40 lines that override a shared one on purpose -->

## Project facts shared agents read
- Full verification command: `<cmd>`  · Runtime checks: `<Playwright | Maestro | …>` (viewports live in DESIGN.md's Layout)
- Navigation paths (changes require flows.md): `src/app/**`
- User-facing string paths (literals must resolve to words.md): `src/**/*.tsx`
- References file for shared skills: docs/workflow-references.md
- Core path (tier A when a change touches it): `<the flows or paths that do the job the product brief names>`
- Owner time budget: `<minutes>` minutes a week, set by the owner at adoption; owner minutes are recorded in docs/records/measurements.csv.

## Project stages and gates
- `<G-name>`: <what it checks, who runs it, evidence>

## Irreversible actions
Each is refused or asked in .claude/settings.json, or blocked by a hook, and runs only after the challenger returns PROCEED; where no hook runs, the agent checks this itself (`.mandate/RULES.md`, section 11). The owner approves each release action at its prompt (`.mandate/RULES.md`, section 9).
- Pushing to the default branch or pushing tags, publishing a package, creating a release: asked.
- <production deploy | data migration | a run billed to a paid account>: `<the command>`; the owner adds
`Bash(<the command> *)` to `ask` in .claude/settings.json by hand (no agent edits that file).

Refused in every project, whatever the action: a forced push, skipping hooks, merging past the required checks, deleting the repository or changing its visibility, an agent editing the settings files.

## Hygiene
- owner-names: [`<first name>`, `<handle>`]  <!-- words the lint treats as the owner's name; FAIL in a public repo -->
- public-emails: [`<address>`]  <!-- e-mail addresses that are meant to be public (support, contact); H4 allows these, example.com and [redacted] -->
- public-phones: [`<number>`]  <!-- phone numbers that are meant to be public; H8 allows these and `[redacted phone]` -->
- pinned-records: [`<path or glob>`]  <!-- files outside docs/records/ that may carry `layer: records`; also list each under "Frozen and pinned" in docs/README.md -->
- generated: [`<path>`]  <!-- generated documents that carry a `generated:` header; add `(source: <path>)` to fail when that source is newer than the header commit -->

## Tracking
- Issue tracker: <none | name and project key> · Mirror: <none | human-readable mirror of docs/product/brief.md, owner's choice>
