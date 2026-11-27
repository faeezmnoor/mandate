<!-- layer: knowledge · status: living · verified: YYYY-MM-DD · budget: 100 lines -->
# Documents — <project>

Harness: mandate `<version>` · Profile: <minimal|standard|full> · UI: <yes|no> · DB: <yes|no> · Visibility: <public|private> · Lint: `bun .mandate/mandate-check.mjs .`
Visibility is the declared setting the lint applies (rules S1, H4 and H6), not a reading of the hosting site; making the repository public is the owner's decision.
Harness audit (HARNESS.md §11, mandate-check rule ST7): audit: last YYYY-MM-DD · next YYYY-MM-DD

## Read first
1. AGENTS.md (and CLAUDE.md) · 2. STATE.md · 3. this file · 4. the current slice's `docs/slices/<id>-<slug>/brief.md`

## Where each fact lives
| Fact | File |
| --- | --- |
| Current state, next, blocked | STATE.md |
| Owner's open items | docs/OWNER-QUEUE.md |
| Direction and order of work | docs/roadmap.md |
| Why the product exists, for whom, glossary | docs/product/brief.md |
| Journeys and flows | docs/product/flows.md |
| How it is built | docs/architecture/overview.md; schema.md and code-map.md (generated) |
| Decisions and owner rulings | docs/decisions/ |
| Design tokens and rules | DESIGN.md; docs/design/ |
| Lessons | docs/lessons.md |
| How work runs here | docs/workflow.md |
| Mandate's rules in one page, the lint and the gate script (copied, never edited) | `.mandate/RULES.md`; `.mandate/` |
| Open work | docs/slices/ |
| Records, not reading | docs/records/, docs/_archive/ |

## Frozen and pinned
- `<path>` — frozen (decision 00NN) / pinned (why)

## Decisions (generated)
<!-- gen-decision-index -->

## Roster (generated)
<!-- gen-roster -->
