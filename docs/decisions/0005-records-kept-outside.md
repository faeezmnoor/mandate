---
status: accepted
date: 2026-11-22
decision-makers: the maintainer
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# Records of work on Mandate are kept outside this repository

## Context and problem statement
Every adopting repository keeps its slices, gate ledgers, reviews and measurements in its own docs/slices/ and docs/records/ (T6). The records of work on Mandate itself name other repositories and the rulings that apply to them, which are private detail that must not enter a public artefact (T4.5, T10.1). This repository's tier would otherwise require those folders here.

## Considered options
- A. Keep the slice folders, gate ledgers, reviews and measurements for work on Mandate in a separate private repository; gate-check stamps this repository's commits from there with its `--target` option.
- B. Keep them here after redaction.
- C. Keep no records.

## Decision outcome
A. The records stay complete where they are written, and nothing in them has to be redacted before publication. A gate ledger in the private repository names this repository as its target, and gate-check records this repository's commit in each stamp, so evidence still binds to the exact commit it certifies (T5.4).

## Consequences
- Good: no private detail can leak through a record; T6 still holds for the private repository.
- Bad: an outside reader cannot inspect the gate evidence for a release of Mandate; the release notes in CHANGELOG.md and the public review of each release carry what can be published.
