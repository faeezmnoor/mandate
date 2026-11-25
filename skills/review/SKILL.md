---
name: review
description: "Reviews any diff in a repository that uses Mandate, read-only: one review lane per dispatch (correctness; security and privacy; performance and accessibility; design; words), findings scored by severity and confidence, seeded defects, a delete list and one VERDICT line, with a second reviewer confirming each P0 and P1. Use for 'review this PR', 'review this slice' and the REVIEW stage. Not for fixing the findings."
---
# review

Implements: T5.2, T5.3, T5.6, T3.4 (FOUNDATIONS.md).

Review lanes run in parallel, one reviewer each, fresh context. Scope: the diff, the files it touches, brief.md, notes.md "Builder decisions". Never the whole plan.

Scoring: severity (P0 data loss, security, money, privacy; P1 wrong behaviour on a main path; P2 wrong on a rare path; P3 quality) × confidence (0–100). Drop below 75 except P0 at 50 or more.

Every reviewer: seeds at least six defects one at a time, restores each from a saved copy, reports caught and survived; returns a delete list; applies the pre-review checklist (references/checklist.md); writes `docs/records/reviews/<id>-<slug>-<review-lane>.md` with exactly one `VERDICT: APPROVE|BLOCK` line; the orchestrator commits it.

Confirmation: for every P0 or P1 finding, a second fresh reviewer confirms or refutes it before the fix round.

Fix rounds: collect all review lanes, send one combined fix round to a fresh builder, cap two; re-run only review lanes whose subject changed; a fix touching only tests or comments needs only the correctness review lane. New ideas become follow-ups, never scope.

Design review lane: rendered evidence at declared viewports only; Before / After / Why. Words review lane: every string resolves to docs/design/words.md; ux-writing.md rules where the profile has it; no repeated phrasing on adjacent surfaces.
