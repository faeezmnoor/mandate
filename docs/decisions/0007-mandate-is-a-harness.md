---
status: accepted
date: 2026-11-24
decision-makers: the owner (ruled by owner)
consulted: a survey of the vocabulary of harness engineering (2026-11-23); the owner's approved opening (2026-11-24, decision 0008)
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-24 · budget: 80 lines -->
# Mandate's names follow the field's vocabulary, and it describes itself in the opening the owner approved

## Context and problem statement
Mandate's category word was "standard", and the same word named the reference document, the lint, the vendored folder, the AGENTS.md header key and the docs/README.md declaration. The field calls the instructions, tools, hooks and checks around a coding agent a harness: OpenAI named the practice harness engineering, and Birgitta Böckeler's article on martinfowler.com divides a harness into guides and sensors and calls the part a user builds an outer harness. Mandate's own terms also broke T10.2: "tier" meant both a repository's file set and a model class, the lint's State rule ids repeated the tenet ids T1 to T7, several things had two or three names, and the reference document kept a second glossary. The owner directed on 2026-11-23 that Mandate be called a harness and that every document use the industry's terms. FOUNDATIONS.md changes only by a decision of Mandate's owner, who maintains it (its section 9).

Amended on 2026-11-24. The one-sentence self-description this record first chose, "Mandate is a harness for Claude Code: …", described Mandate by its parts and in the field's terms, not by what it gives the person who uses it. That day the owner rejected a draft first sentence built from internal terms, such as slice, lint and gates, and approved an opening in plain words, which replaces the earlier self-description (decision 0008).

Accepted on 2026-11-24, ruled by the owner. The names follow the owner's direction of 2026-11-23; the self-description follows the opening the owner approved on 2026-11-24 with six rulings and amended the same day, with which README.md opens.

## Considered options
- A. Call Mandate "a harness for Claude Code", rename every name code depends on, and keep one glossary in FOUNDATIONS.md §2.
- B. Keep "standard" for the two rule documents and call only the plugin a harness.
- C. Call Mandate a toolkit.
- D. Call Mandate a methodology, or a method.
- E. (2026-11-24) Describe Mandate in the opening the owner approved, which says in plain words what it gives, and keep "harness" as the word an expert looks for.

## Decision outcome
Chosen option: A for the names, and, since 2026-11-24, E for the self-description (below). A, because it gives Mandate the category noun a reader of the field already knows, and one name for each thing. The qualifier "for Claude Code" stayed in that description, because a bare "harness" also names an agent runtime, which Mandate is not. The renames:
- The reference document is HARNESS.md, "The harness reference", with sections 1 to 12.
- The lint is mandate-check (scripts/mandate-check.ts, dist/mandate-check.mjs and the CI step); its vendored folder is `.mandate/`.
- The AGENTS.md header key is `mandate:`, and the docs/README.md declaration reads `Harness: mandate X · Profile: Y`.
- A repository's file set is its profile (`profile:`, `--profile`; minimal, standard or full). "Tier" means only the model tier A, B or C.
- The lint's State rules are ST1 to ST7.
- The roles dispatched per type of work are the roster (skills/deliver/references/roster.md). The table of a repository's roles that gen-roster writes into docs/README.md, under the heading "Roster (generated)", is the role list.
- Environment variables start with `MANDATE_`, and a migration slice is named adopt-mandate.
- FOUNDATIONS.md has one glossary in its §2 and reads MUST, SHOULD and MAY as BCP 14 does (versions 0.6.0 and 0.6.1); no tenet, requirement, goal or non-goal changed in meaning.

B was not chosen because it gives one thing two category nouns, and a reader must learn that both mean Mandate. The word "standard" survives only as plain English and as the name of the middle profile.

C was not chosen because a toolkit is a set of tools a person picks from, as Spec Kit describes itself; Mandate is rules plus checks that refuse work (hooks, gates, the lint).

D was not chosen because Superpowers and the BMAD Method (an open-source framework of agent roles and workflows) use methodology and method for a way of working the agent is taught; Mandate also enforces its method with guards and sensors, and the label would hide the enforcement.

E was chosen on 2026-11-24 for the self-description, and A still holds for the names. The self-description is the approved opening, which begins: "Mandate is a plugin for Claude Code. It gives every project you build with AI coding agents the same structure, so that work is handed over, checked and decided on in the same way in every project." README.md opens with it, and both plugin manifests carry those two sentences. "Harness" stays the word an expert looks for: the glossary's Harness row defines it, and each document is to explain it in a clause where a newcomer first meets it. The word "planted" is in use again, as in "a fault planted on purpose", because the approved opening uses it (decision 0008).

Sources: openai.com/index/harness-engineering; martinfowler.com/articles/exploring-gen-ai/harness-engineering.html; mitchellh.com/writing/my-ai-adoption-journey ("engineer the harness"); anthropic.com/engineering/effective-harnesses-for-long-running-agents and /building-effective-agents (orchestrator and workers); code.claude.com/docs (subagent, skill, hook, main conversation); agents.md; the self-descriptions of Spec Kit, Superpowers and BMAD. CREDITS.md credits the first two.

This decision serves T10.2.

## Consequences
- Good: a reader who knows the field reads Mandate's documents without a translation table, and the glossary is the one place each term is defined.
- Good: "tier" has one meaning, and a lint rule id can no longer be read as a tenet.
- Bad: a repository that adopted an earlier build must rename its vendored folder, its header key and its declaration line when it moves to the version carrying this change; the lint keeps no alias for the old names.
- Bad: a link into the reference document by section number or by file name breaks.
- Decisions 0002 and 0006 stay as written. Accepted, this record supersedes them on two points: FOUNDATIONS.md is no longer called section 1 of a larger text, and its citations name HARNESS.md with the new numbers.
- scripts/retired-names.test.ts fails if the contents of a tracked file outside the accepted decision records under docs/decisions/ hold a name on the retired list (scripts/lib/retired-names.ts); it reads file contents, not file names. Retired synonyms that are ordinary words ("agent", "task", "user", "concern", "cell") cannot be caught by a pattern and are not on the list.
