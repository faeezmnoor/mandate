---
name: audit-instructions
description: "Audits, read-only, the instructions an agent receives in a repository that uses Mandate: HARNESS.md, the entry files, path-scoped rules, agent and skill bodies, hooks, lessons and the user-level instruction block. It finds collisions, vague or stale rules and present-tense text for machinery that does not exist, gives each finding an id A01… for approval, and applies only approved ids. Use for 'audit my setup', 'harness audit' or 'audit the instructions', and after a model upgrade. Not for a review of a code change."
---
# audit-instructions

Implements: T9.2, T1.3, T1.5 (FOUNDATIONS.md).

The instructions audit, one of the three harness audits (HARNESS.md §11 "Harness audit"). Harness drift is the gap between what the current model needs and what the setup still assumes it needs. It shows as a rule the model ignores, a process that no longer makes sense, inconsistent output, or output that follows the rules and is worse for it. This audit finds where instructions collide or are vague. Sister audits: audit-skills (S-ids), audit-memory (M-ids); run all three after a model upgrade.

## 0. Before anything
- Open a slice (`docs/slices/<id>-harness-audit/` with brief.md and gates.md), or dispatch read-only with the first prompt line `Brief: none (read-only)`, a `Tier:` line and a read-only role (a `Role: reviewer` line, or a read-only agent type; scripts/hooks/README.md). Tier A for the audit and the rulings.
- Load references/finding-form.md (the five-part form, ids, goal-alignment line, protected list) and references/output-shape.md (the output's sections).
- **Read-only until approval.** No file outside the audit's own output is edited in this pass.

## 1. Scope (read, never edit)
- This repository's HARNESS.md, AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, docs/roadmap.md, docs/workflow.md, docs/lessons.md, the decision records.
- Every plugin file an agent reads as instruction: agents/*.md, skills/*/SKILL.md and references/, hooks/hooks.json, scripts/hooks/*.sh, templates/AGENTS.md, CLAUDE.md, STATE.md, .claude/rules/.
- The Mandate block of the user-level instruction file (templates/user-claude-md-snippet.md is its source; the owner's file: read it, propose, never edit it).
- In each adopted repository named by the slice: AGENTS.md, CLAUDE.md, unscoped .claude/rules/*.md, docs/workflow.md, the head of STATE.md, the lesson ids.
- A finding in a plugin file is a change to Mandate, offered upstream or made in your fork; a finding in a project's own file is applied in that project.

## 2. Measure the always-loaded cost
For each file in each read-first chain and for the user-level file: lines, words, characters, the longest line. Run the lint (`bun .mandate/mandate-check.mjs .` in a project) and note B8 and B9. Write the table in the output's "Always-loaded cost" section; it is the baseline the next audit compares against.

## 3. Ask each instruction the four questions
What exact behaviour should it change? Where should it apply? Does another file disagree? Does the original problem still exist? Then the checks that found most drift in earlier audits:
- A rule defined in two or more files with different text: find the single source of truth (by the precedence sentence in HARNESS.md §10) and propose pointers for the rest.
- Present tense for something that does not exist: check every named script, file, group, generator and command on disk (`ls`, `git ls-files`, grep the code), never from memory.
- A count, a version or a date written in prose that a file already holds (VERSION, the decision index).
- A lesson id cited in a shared file (ids are per repository; cite the rule's text and its HARNESS.md section).
- A cadence ("monthly", "at adoption") with no trigger that fires it.
- A budget met by compressing into long lines (the unit the test measures is not the unit read).
- A rule that names a model, alias or tier outside docs/workflow-models.md.

## 4. Write the findings
One five-part block per finding, with its id and goal-alignment line (references/finding-form.md). Group as the output shape says: apply now, needs the owner, rejected, not covered. A change that would loosen any goal's test is REJECTED with the reason; a change that tightens one goes to the owner. Protected items (HARNESS.md §11) are never proposed for retirement or for a rewrite in substance; a wording correction to an owner-ruled text is a needs-the-owner finding.

## 5. Approval
Who approves which id is the approval rule in HARNESS.md §11 "Harness audit"; the slice's rulings file records each ruling. Needs-the-owner items go to the owner one at a time, most urgent first, each as one decision page.

## 6. Apply only approved ids
In a build slice, one small commit per finding group. Each applied id gets one ledger line in the slice's notes.md (id → change, `file:line` before → after, or "pointer to `<home>`"). When a rule lives in several files, keep the home the ruling names and replace the others with a pointer sentence; no rule may end with zero homes. A ruling that cannot be built without loosening a goal stops on that item and is recorded.

## 7. Verify the files
- The full verification command exits 0; the lint ends at 0 FAIL.
- For each applied id: the old text is gone (grep), the home holds the rule, every pointer names an existing file.
- The protected list is intact (the goals G1 to G8 in FOUNDATIONS.md §5 unchanged, every owner ruling unchanged, every lesson id still present).

## 8. Fresh-session check before any claim
Run the cold-start skill in a fresh session. Do not claim the harness improved until it passes; record the result in STATE.md, and set the `audit: last … · next …` line in docs/README.md (Minimal: the AGENTS.md header; lint ST7), with the next date as HARNESS.md §11 "Harness audit" sets it (at most six months on, or twelve after an audit that applied no finding; after two such audits in a row, whether to keep auditing goes to the owner).
