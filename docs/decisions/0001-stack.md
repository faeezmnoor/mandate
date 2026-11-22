---
status: accepted
date: 2026-11-22
decision-makers: the maintainers
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# Stack and runtime

## Context and problem statement
Mandate is a Claude Code plugin plus a lint that every adopting repository vendors as one file. Its checks must run the same on a developer's machine and in CI, with nothing to install beyond one runtime, and the vendored lint must not pull in third-party packages that an adopter would have to trust.

## Considered options
- A. Bun and TypeScript with no dependencies beyond Bun; hook scripts in bash with jq; the lint bundled into one file by Bun.
- B. Node.js and TypeScript with an npm package for the lint.

## Decision outcome
A. One runtime runs the tests, the scripts and the bundled lint; the bundle has no external imports (scripts/build-lint-bundle.ts refuses one), so an adopter vendors one file. Hooks stay in bash with jq because Claude Code runs them as shell commands.

## Consequences
- Good: no dependency tree to audit; the vendored lint is one file pinned to a version.
- Bad: adopters need Bun installed; Windows is not tested.
