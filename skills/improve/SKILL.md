---
name: improve
description: "The self-improvement run across the repositories that use Mandate: reads gate fire-rates, recurring findings, fix rounds, tokens per slice, owner minutes, cold-start results, mandate-check findings and version drift across repositories, and proposes changes without applying them. Run it at every epic's CLOSE and when rule ST7 or fleet-check warns; it calls a harness audit when its signals say so. Not for a review of a code change."
---
# improve

Implements: T9.1, T3.5, T7.5 (FOUNDATIONS.md).

When it runs: at every epic CLOSE, and whenever lint ST7 warns (the audit line is missing or due) or fleet-check warns (version drift, or `models-verified:` older than 90 days).

Inputs: docs/records/measurements.csv; docs/records/reviews/ (finding classes and frequency); gates.md of closed slices (which gates fired); the lint's last reports; docs/inbox.md history; owner feedback captured.

Output: one short report in `docs/records/improve/<date>.md` (under 300 words): what fired, what recurred, cost against the baseline, three proposals at most. Proposals that change a shared role, skill, template or rule are recorded in the adopter's fork of Mandate or offered upstream as an issue; project-only proposals go to the project's owner queue or roadmap "Later".

Fleet (run from the Mandate repository): `bun scripts/fleet-check.ts <file listing one repository path per line>` prints each repository's declared version, vendored bundle version, mandate-check result under its own bundle and under the current one, STATE.md age, open owner items and the last cold-start test. A repository two minors behind, or green under its own bundle and red under the current one, is a proposal: copy the current bundle into it.

## User-level block, monthly
At the first run in each calendar month: compare the bullets under "## Mandate" in the owner's user-level `CLAUDE.md` (in the Claude Code configuration folder) with the block in templates/user-claude-md-snippet.md, line for line, the two placeholders filled. Any difference (a line missing, extra or reworded) goes in the report with both texts; the template is the source. The skill reads that file and never edits anything in the configuration folder.

## Cheap signals that call a harness audit
Any one of these signals, read at each run, calls the three audit skills (audit-instructions, audit-skills, audit-memory) before the date on the audit line:
- a model upgrade: an alias in agents' `model:` now resolves to a new model, or docs/workflow-models.md changes;
- a rule ignored or a skill skipped twice in reviews or owner feedback (the same finding class recurring);
- cold-start failed, or its last run is older than 35 days;
- lint WARN count rising two months running, or a read-first chain over its word budget (B9);
- fleet-check shows version drift across the fleet;
- lint ST7 warns: the `audit:` line's next date has passed.
Record the signal and the date in the report; the audit line in docs/README.md keeps the dates (HARNESS.md §11 "Harness audit").

Never applies a change. Never lowers a budget or a gate to make a number look better.
