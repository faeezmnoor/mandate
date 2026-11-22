---
name: fix-pass
description: "Applies two to eight small, well-scoped fixes in one slice, each independently revertable and committed on its own: a batch of urgent interface fixes, polish after a release, an accessibility clean-up. The deliver skill's BUILD stage names it. Use when the fixes are known before the work starts. Not for a refactor, a schema change or a bug of unknown cause."
---
# fix-pass

Implements: T5.3 (FOUNDATIONS.md).

Each fix: its own task id in tasks.md, its own failing test (or rendered evidence for a visual fix), its own commit with the task id in the message, independently revertable. Never bundle two fixes in one commit.

Order fixes by risk, lowest first. After each: the affected tests. At the end: the full verification command exits 0.

A fix that grows beyond one task becomes its own slice; stop and report.
