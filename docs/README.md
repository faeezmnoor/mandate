<!-- layer: knowledge · status: living · verified: 2026-11-24 · budget: 100 lines -->
# Documents — mandate

Harness: mandate 0.2.0 · Profile: standard · UI: no · DB: no · Visibility: public · Lint: `bun run scripts/mandate-check.ts .`
Visibility is the declared setting the lint applies (rules S1, H4 and H6), not a reading of the hosting site; making the repository public is the owner's decision.
Harness audit (HARNESS.md §11, lint ST7): audit: last 2026-11-22 · next 2027-05-22

## Read first
1. AGENTS.md (and CLAUDE.md) · 2. STATE.md · 3. this file · 4. the current slice's brief

## Where each fact lives
| Fact | File |
| --- | --- |
| Current state, next, blocked | STATE.md |
| Owner's open items | docs/OWNER-QUEUE.md |
| Direction and order of work | docs/roadmap.md |
| What Mandate is for, and for whom | docs/product/brief.md |
| Terms (the one glossary) | FOUNDATIONS.md §2 |
| How to install and adopt it | README.md; docs/quick-start.md |
| A worked slice (its own root, declared under `examples:` in docs/workflow.md) | docs/example/ |
| The requirements every rule implements | FOUNDATIONS.md |
| The harness reference | HARNESS.md (version in VERSION) |
| Lint rule detail and fixtures | scripts/README-lint.md; scripts/fixtures/ |
| How it is built | docs/architecture/overview.md |
| What a project is made of, and who writes and reads each document | docs/anatomy.md |
| How Mandate relates to Claude Code, other tools and newer models | docs/claude-code-and-models.md |
| What the settings file refuses, asks and misses | docs/permissions.md |
| Decisions | docs/decisions/ |
| Templates for every canonical file | templates/ |
| Shared roles, skills, hooks, scripts (the plugin) | agents/, skills/, hooks/, scripts/ |
| Models per tier | docs/workflow-models.md |
| Lessons | docs/lessons.md |
| Credits and licence notices; how to contribute; how to report a vulnerability | CREDITS.md; CONTRIBUTING.md; SECURITY.md |
| How work runs here | docs/workflow.md |
| Open work | docs/slices/ (slice folders about Mandate are kept outside this repository) |
| Records, not reading | docs/records/, docs/_archive/ |

## Frozen and pinned
- docs/decisions/*.md — frozen once accepted (supersede, never edit)
- FOUNDATIONS.md — changes only by decision (its §9)

## Decisions (generated)
<!-- gen-decision-index -->
| No. | Title | Status | Date |
| --- | --- | --- | --- |
| 0009 | FOUNDATIONS.md names no version of Mandate | proposed | 2026-11-27 |
| 0008 | Foundations 0.7.0: the structure leads the mechanisms, under a plain statement of purpose | accepted | 2026-11-24 |
| 0007 | Mandate's names follow the field's vocabulary, and it describes itself in the opening the owner approved | accepted | 2026-11-24 |
| 0006 | FOUNDATIONS.md cites the sections of STANDARD.md as "STANDARD.md §N" | accepted | 2026-11-22 |
| 0005 | Records of work on Mandate are kept outside this repository | accepted | 2026-11-22 |
| 0004 | The version line starts at 0.1.0 | accepted | 2026-11-22 |
| 0003 | MIT licence; copyright the Mandate contributors | accepted | 2026-11-22 |
| 0002 | FOUNDATIONS.md is section 1 of the standard | accepted | 2026-11-22 |
| 0001 | Stack and runtime | accepted | 2026-11-22 |

## Roster (generated)
<!-- gen-roster -->
| Agent | Model | Tier | Kind |
| --- | --- | --- | --- |
| bookkeeper | haiku | C | shared |
| builder | sonnet | B | shared |
| challenger | opus | A | shared |
| debugger | sonnet | B | shared |
| designer | sonnet | B | shared |
| planner | opus | A | shared |
| qa | sonnet | B | shared |
| reviewer | opus | - | shared |
| search | haiku | C | shared |
