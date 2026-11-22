---
status: accepted
date: 2026-11-22
decision-makers: the maintainer
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# The version line starts at 0.1.0

## Context and problem statement
The standard is versioned and every adopting repository records the version it follows (T8.4); the standard check compares the declared version with the vendored bundle's within one minor (rules S5 and S9). The first public release needs a version that tells adopters how stable the rules are. Several rule groups are not yet built, and the public guide does not yet exist (docs/roadmap.md, Known gaps).

## Considered options
- A. Start at 0.1.0 and stay below 1.0.0 until the known gaps are closed.
- B. Start at 1.0.0.
- C. Continue the version numbering of a pre-release line.

## Decision outcome
A. A 0.x version says that a minor release may change a rule. VERSION, dist/VERSION, the two files in .claude-plugin/, the first CHANGELOG heading and the docs/README.md declaration move together, and CI fails when one differs.

## Consequences
- Good: adopters can see from the number that rules may still change; 1.0.0 is kept for a release with no known gap on the roadmap.
- Bad: a repository that adopts 0.1.0 must re-vendor within one minor to keep rule S9 green.
