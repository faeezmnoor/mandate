---
name: audit-skills
description: "Audits, read-only, the skills and agents a session can be offered in a repository that uses Mandate: the trigger map, overlapping or over-broad descriptions, dead references to paths, hosts or tools, superseded or unused copies, skills with side effects that the model can start, and the cost of descriptions. Each finding gets an id S01… for approval, and only approved ids are applied. Use for 'audit my setup', 'harness audit' or 'audit the skills', and after a model upgrade. Not for writing a new skill."
---
# audit-skills

Implements: T9.2, T8.2 (FOUNDATIONS.md).

Part S of the harness audit (HARNESS.md §11 "Harness audit"). Skills compete when two descriptions claim the same request, when a description is broader than its job, when an unused skill still costs tokens in every session, or when a skill points at something that no longer exists. Sister audits: audit-instructions (A-ids), audit-memory (M-ids).

## 0. Before anything
- Open a slice, or dispatch read-only with the first prompt line `Brief: none (read-only)`, a `Tier:` line and a read-only role (a `Role: reviewer` line, or a read-only agent type; scripts/hooks/README.md). Tier A for the audit and the rulings.
- Load the finding form and the output shape from the audit-instructions skill: its references/finding-form.md and references/output-shape.md (the single source of truth for both).
- **Read-only until approval.** Never edit a skill owned by another plugin or by the owner in this pass; propose.

## 1. Inventory (read only)
One row per source, with skill and agent counts and the summed characters of name plus description:
- this plugin's skills/ and agents/ (and the installed plugin cache, to confirm it matches the repository);
- the user-level skills and agents folders, and any synced or account-level plugins listed in this session;
- each adopted repository's .claude/skills and .claude/agents, and any parent folder's.
Note which skills the session listing shows by name only: that is a description budget already spent.

## 2. Trigger map
For the owner's common requests (review this PR, review this slice, ship it, deploy, fix this bug, plan this feature, design this screen, run QA, update the docs, what's the status, start a new project, council this, close the slice, write a handover, audit my setup, and any the slice adds), list every claimant whose description or trigger list carries the phrase or a close synonym, the skill Mandate says should own it (HARNESS.md §10 roster, the deliver stages), and the conflict.

## 3. Check each skill and agent
- Description: says what the skill does and when to use it, with its trigger phrases; at most one "Not for" clause, naming a situation and never another tool; under 600 characters; strict YAML (quoted when it holds `: `).
- Dead references: every path, host, tool, script and folder it names exists on this machine (`ls`, `test -e`); a path from another machine is dead here.
- Superseded or duplicated: the same skill under another name; a project-local copy of a shared role or skill (lint A1 catches prefixed names); a body over 150 lines (A3) or a specialist over 80 (A2).
- Unused: no workflow, skill or agent names it, and its description still loads in every session.
- Side effects: skills the model may start that push, deploy, spend money or publish, and whether a gate stands in front of them.
- Review skills that edit code: a review or QA skill that edits code, against "reviewer and qa never fix".

## 4. Write the findings
One five-part block per finding with its S-id and goal-alignment line. Owner-installed or synced skills are proposed to the owner, never edited; project-local skills go to that repository's re-apply slice. A removal that would lose a rule names the rule's new home first, or is REJECTED.

## 5. Approval, apply, verify
- Apply only ids ruled under the approval rule in HARNESS.md §11 "Harness audit" and listed in the slice's rulings file, one small commit per group, with a ledger line each in notes.md.
- Verify: the frontmatter test (scripts/frontmatter.test.ts) and the lint pass; the session listing in a fresh session shows a description for every Mandate skill; a fresh session asked each mapped request loads the skill the map says should own it (record pass or fail per row).

## 6. Fresh-session check before any claim
Run the cold-start skill in a fresh session; no improvement is claimed until it passes. Set the `audit:` line in Mandate's docs/README.md (lint ST7; HARNESS.md §11 "Harness audit").
