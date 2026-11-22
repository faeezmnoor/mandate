---
status: accepted
date: 2026-11-22
decision-makers: the maintainer
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# MIT licence; copyright the Mandate contributors

## Context and problem statement
Mandate is meant to be adopted, forked and adapted by people with no history in the repositories it came from (T10). An adopter vendors its lint bundle into their own repositories, public or private, and copies its templates into their own files. The licence must allow all of that without asking, and the copyright line must name no person (T10.1).

## Considered options
- A. MIT, copyright "the Mandate contributors".
- B. Apache 2.0, with its patent grant and notice requirements.
- C. A share-alike licence for the text and MIT for the code.

## Decision outcome
A. MIT is the shortest permissive licence and the one most adopters already accept; it covers the text, the templates, the plugin and the vendored bundle alike, so a vendored file carries no extra obligation beyond the notice. The copyright holder is the contributors as a group.

## Consequences
- Good: an adopter may vendor, fork and modify any part, including in a private repository (FOUNDATIONS.md §9).
- Bad: no patent grant; forks need not share their changes back.
