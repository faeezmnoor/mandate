---
status: accepted
date: 2026-11-22
decision-makers: the maintainer
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# FOUNDATIONS.md is section 1 of the standard

## Context and problem statement
The standard has two kinds of text: the Foundations, which state its purpose, terms, goals and the tenets T1 to T10 with numbered requirements, and the operating rules, which say which files, roles, checks and stages implement them. The Foundations refer to the operating rules by section number (section 3 for the file map, section 4 for tiers, section 7 for state, sections 10 to 13 for design, agents, enforcement and migration). The two texts change at different rates: the Foundations only by the maintainer's decision (its section 9), the operating rules with every release. This decision serves T10.2 and the traceability rule of FOUNDATIONS.md §8.

## Considered options
- A. FOUNDATIONS.md is its own file and is section 1; STANDARD.md holds sections 2 to 13 under their existing numbers and opens with a reading line that says so.
- B. One file, with the Foundations as section 1 and the operating rules renumbered after it.
- C. FOUNDATIONS.md as its own file, with its section references rewritten to point into a renumbered STANDARD.md.

## Decision outcome
A. The Foundations stay word for word, so every reference in them to sections 3, 4, 7 and 10 to 13 stays true, and a change to the operating rules never touches the approved text. Each rule in STANDARD.md ends with the requirement ids it implements, and scripts/traceability.test.ts checks that every cited id exists in FOUNDATIONS.md.

## Consequences
- Good: the Foundations can be read, cited and versioned on their own; the operating rules can be revised without reopening them.
- Good: on disagreement the order is FOUNDATIONS.md, then STANDARD.md (STANDARD.md §11, Precedence).
- Bad: a reader needs two files to read the whole standard; the reading line at the top of STANDARD.md says which.
