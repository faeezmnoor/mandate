---
status: accepted
date: 2026-11-24
decision-makers: the owner (ruled by owner)
consulted: an audit of the earlier rules Mandate was built from, against Mandate, and a council of five advisors, one agent arguing against them and a chair (2026-11-24)
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-24 · budget: 80 lines -->
# Foundations 0.7.0: the structure leads the mechanisms, under a plain statement of purpose

## Context and problem statement
An audit on 2026-11-24 compared every idea of the earlier rules Mandate was built from with Mandate's own text. It found the structure intact: the three layers, the file map, the profiles and the state file are all in HARNESS.md and checked by mandate-check. It also found that the documents mostly did not tell a reader about them; 32 ideas that are kept were explained in neither the README nor the Foundations. Two sentences of FOUNDATIONS.md 0.6.1 contradicted the owner's purpose. Section 1 made Claude Code the runtime and said nothing was tried outside it, and the non-goals excluded every other runtime. Yet handing work over between agents and between AI models is one of the reasons Mandate exists. The goals tested a fresh agent but not another AI model, and had no test of who decides what. The owner approved a new opening for the README on 2026-11-24, with the order of its ideas as the order of the public documents, and asked for the matching changes to the Foundations. FOUNDATIONS.md changes only by a decision of its maintainer (its section 9), and Mandate's owner is its maintainer.

## Considered options
- A. Describe Mandate by the six properties first proposed for it, each of equal weight.
- B. Lead with decision rights: the owner decides direction and money, and agents decide the rest.
- C. Lead the mechanisms with the structure, under a plain statement of what Mandate is for.

## Decision outcome
Chosen option: C, because the structure is what the scaffold writes into every repository and what holds what is done and next, the product documents and who decided what; the decision rights and the checks work through it. The owner ruled it on 2026-11-24 by approving the opening and its consequences for the Foundations. FOUNDATIONS.md becomes version 0.7.0:
- Section 1 names the structure in the purpose, and "Claude Code for the plugin" replaces "Claude Code as the runtime": Mandate works best with Claude Code, and the structure is plain text in open formats so that any agent or AI model can pick a repository up.
- Goal G1 becomes "Any agent or AI model can pick a repository up from its files", with a test to be run on two model tiers. G4 counts shared skills as well as roles, G6 adds that no role or skill file points at a missing path, and the new G8 is "Decisions follow the decision rights".
- The non-goal "A product method" becomes "What to build", the other runtimes leave the third non-goal, and a new non-goal says Mandate does not replace Claude Code.
- The glossary gains Structure, Project, Handover, Decision rights, Significant decision, Enforced rule, Instructed rule, Layer and Read-first chain; a seeded defect is "a fault planted on purpose".
- T8 is titled "One structure and one set of roles", T8.3 names the DESIGN.md format, and T9.2 gains the audit's stop rule.

A was not chosen because six equal claims give a reader no order, and three of them overlap features Claude Code already has and keeps adding.

B was not chosen because decision rights are two requirements of T1, with no measurement behind them yet, while the structure is the part every repository already carries.

No tenet changes rank, no requirement id changes, and the words of T8.3 and T9.2 change as listed above. HARNESS.md keeps its section numbers and titles, and no name that code depends on changes. Mandate's version stays 0.1.0.

This decision serves T6, T8 and T10.

## Consequences
- Good: handover between agents and models, and who decides what, are goals with tests, and HARNESS.md §11 tells every audit never to retire them.
- Good: the plain words the opening uses for parts of Mandate each have one meaning in the glossary: structure, project, handover, a bigger choice (the Significant decision row), and enforced and instructed rules.
- Bad: the goal G1 test on two model tiers has not been run yet; until a run on two tiers is recorded, G1 is a goal and not a result. The cold-start skill and the cold-start test of HARNESS.md §6 describe that run: one fresh agent on each of two model tiers, each result recorded.
- HARNESS.md §11 "Audit schedule" and the audit-instructions skill carry the stop rule of T9.2, and HARNESS.md §5 "Other runtimes" cites FOUNDATIONS.md §1 only for what that section says.
- Deliberately not claimed: that Mandate has been tried with another coding tool, or that another coding tool or AI model is supported. A document may say so only after the G1 test has passed there and been recorded.
- Deliberately not claimed: any result in time, tokens or defects, until the measurements hold numbers.
- The word "planted" is in use again, as in "a fault planted on purpose"; the retired list still catches the forms that name a defect or a bug which its test lists (scripts/lib/retired-names.ts), because "seeded defect" stays the glossary's term.
- Decision record 0007, still proposed, is amended on the same day: the approved opening is Mandate's self-description.
