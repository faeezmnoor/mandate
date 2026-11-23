---
status: proposed
date: 2026-11-23
decision-makers: the maintainer
consulted: a survey of the vocabulary of harness engineering (2026-11-23)
---
<!-- layer: knowledge · status: living (proposed until accepted) · verified: 2026-11-23 · budget: 80 lines -->
# Mandate is described as a harness for Claude Code, and its names follow the field's vocabulary

## Context and problem statement
Mandate described itself with the word "standard" and as a plugin, and that word was also a name its code depended on: the reference document, the lint, the vendored folder, the AGENTS.md header key and the docs/README.md declaration all carried it. The field around coding agents calls the same thing a harness: the instructions, tools, hooks and checks that surround a model. OpenAI named the practice harness engineering (February 2026); Birgitta Böckeler's article on martinfowler.com (April 2026) divides a harness into guides and sensors; Anthropic's engineering articles on long-running agents use the same noun. A reader who knows that vocabulary had to translate.

Mandate's own vocabulary had further faults. "Tier" meant both a repository's file set and a model class. The lint's State rule ids repeated the tenet ids T1 to T7. A slice, a brief, a review lane and the single source of truth each had two or three names, and the reference document kept a second glossary beside FOUNDATIONS.md §2. This breaks T10.2, which requires every term to be defined once and used with one meaning. The owner directed on 2026-11-23 that Mandate be called a harness and that every document use the industry's terms. FOUNDATIONS.md changes only by a decision of the maintainer (its section 9), so the change needs this record.

## Considered options
- A. Call Mandate "a harness for Claude Code", rename every name code depends on, and keep one glossary in FOUNDATIONS.md §2.
- B. Keep the word standard for the two documents and call only the plugin a harness.
- C. Call Mandate a toolkit.
- D. Call Mandate a methodology, or a method.

## Decision outcome
A. Mandate is "a harness for Claude Code: the instructions, subagents, skills, hooks and checks that surround the agent, and the written rules they enforce". The qualifier "for Claude Code" stays wherever Mandate is described, because a bare "harness" also names an agent runtime, which Mandate is not. The renames:
- The reference document is HARNESS.md, "The harness reference", with sections 1 to 12; every citation was rewritten by script and checked against the old section titles.
- The lint is mandate-check (scripts/mandate-check.ts, dist/mandate-check.mjs and the CI step); its vendored folder is `.mandate/`.
- The AGENTS.md header key is `mandate:`, and the docs/README.md declaration reads `Harness: mandate X · Profile: Y`.
- A repository's file set is its profile (`profile:`, `--profile`; minimal, standard or full). "Tier" now means only the model tier A, B or C.
- The lint's State rules are ST1 to ST7.
- The roles dispatched per type of work are the roster (skills/deliver/references/roster.md; "Roster (generated)" in docs/README.md).
- Environment variables start with `MANDATE_`, and a migration slice is named adopt-mandate.
- FOUNDATIONS.md becomes version 0.6.0: one glossary in its §2, the BCP 14 reading of MUST, SHOULD and MAY, and no tenet, requirement, goal or non-goal changed in meaning.

B lost because it gives one thing two category nouns: a reader meets "harness" in the field and another word here, and must learn that both mean Mandate. The word survives only as plain English and as the name of the middle profile.

C lost because Spec Kit calls itself a toolkit, and the word fits a set of tools a person picks from. Mandate is rules plus checks that refuse work (hooks, gates, the lint), which a toolkit does not do.

D lost because Superpowers and BMAD describe themselves as a methodology or a method: a way of working the agent is taught. Mandate teaches one, but it also enforces it with guards and sensors, and the label would hide the enforcement. Kiro and Agent OS call themselves a system, which says nothing about what kind.

Sources: openai.com/index/harness-engineering; martinfowler.com/articles/exploring-gen-ai/harness-engineering.html; mitchellh.com/writing/my-ai-adoption-journey ("engineer the harness"); anthropic.com/engineering/effective-harnesses-for-long-running-agents and /building-effective-agents (orchestrator and workers); code.claude.com/docs (subagent, skill, hook, main conversation); agents.md; the self-descriptions of Spec Kit, Kiro, Agent OS, Superpowers and BMAD. CREDITS.md credits the first two.

This decision serves T10.2 and T10.

## Consequences
- Good: a reader who knows the field reads Mandate's documents without a translation table, and the glossary is the one place each term is defined.
- Good: "tier" has one meaning, and a lint rule id can no longer be read as a tenet.
- Bad: a repository that adopted an earlier build must rename its vendored folder, its header key and its declaration line when it moves to the version carrying this change; the lint keeps no alias for the old names.
- Bad: a link into the reference document by section number or by file name breaks.
- Decisions 0002 and 0006 stay as written, as history. If this record is accepted, it supersedes them on two points: FOUNDATIONS.md is no longer called section 1 of a larger text, and its citations name HARNESS.md with the new numbers.
- scripts/retired-names.test.ts fails if the contents of a tracked file outside the accepted decision records under docs/decisions/ hold a name on the retired list (scripts/lib/retired-names.ts); it reads file contents, not file names. Retired synonyms that are ordinary words ("agent", "task", "user", "concern", "cell") cannot be guarded by a pattern and are not on the list.
