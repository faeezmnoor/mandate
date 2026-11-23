---
name: build-wave
description: "The build skill for a feature of three or more tasks or any data-model migration, built through its layers under strict test-first development: data model, store or API, screen, component, with a failing test first at every step and one commit per green step. The deliver skill's BUILD stage names it. Use when a builder starts such a feature. Not for a single fix or a bug of unknown cause."
---
# build-wave

Implements: T5.3 (FOUNDATIONS.md).

Order: data model (migration + schema regeneration) → store, service or API route → screen or page → component polish. At each step: failing test first, minimal code to green, refactor, one commit. Never skip a layer to reach the screen.

Before starting: gates.md written (gates skill); brief.md read; strings locked in docs/design/words.md for any new UI text.

After each layer: run the layer's tests only (quiet reporter, log to file, read the tail). At the end: the full verification command from AGENTS.md §2 exits 0.

Stop conditions: tier A work met on a tier B brief (`HALTED`); a task needs a file the brief did not name; a seeded defect survives.
