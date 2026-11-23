---
name: audit-memory
description: "Audits, read-only, the agent's saved memory for repositories that use Mandate: facts that were true when saved and are wrong now, duplicates, contradictions, entries a repository file now holds, and entries that need a date or a review point. Each finding gets an id M01… for approval; only approved ids are applied, and an entry is archived before it is cut. Use for 'audit my setup', 'harness audit' or 'audit the memory', and after a model upgrade. Not for saving a new memory."
---
# audit-memory

Implements: T9.2, T6.3 (FOUNDATIONS.md).

Part M of the harness audit (HARNESS.md §11 "Harness audit"). Memory goes stale: true when saved, wrong now; saved twice in different words; contradicted by a later ruling; or held more strongly by a repository file that a fresh session reads anyway. Sister audits: audit-instructions (A-ids), audit-skills (S-ids).

## 0. Before anything
- Open a slice in the repository that runs the audit, or dispatch read-only with the first prompt line `Brief: none (read-only)`, a `Tier:` line and a read-only role (a `Role: reviewer` line, or a read-only agent type; scripts/hooks/README.md). Tier A: memory carries rules the owner marked as binding.
- Load the finding form and the output shape from the audit-instructions skill: its references/finding-form.md and references/output-shape.md (the single source of truth for both).
- **Read-only until approval.** The memory folders are the owner's; other sessions may be writing to them while you read.

## 1. Scope (read only)
Every file in each memory folder of the owner's Claude projects directory that a session under the projects can load: each folder's index file (always loaded at start in that folder) and every entry it links. Measure each index: lines, words, characters; it is part of the always-loaded cost.

## 2. Ask each memory the three questions
- Is it still true? Check it against the live source (the repository's STATE.md, its decision records, `git log`, the service it describes), never against another memory.
- Which current file proves it? If a repository file now holds the fact (a decision, AGENTS.md, a workflow declaration), that file is the stronger home: propose a pointer.
- Does it need a date or a review point? A fact about a deadline, a price, a version or a person's role without a date is a finding.
Then across memories: duplicates (the same rule in two entries), contradictions (two entries, or an entry and a ruling, that disagree), entries naming a path, tool or repository that no longer exists.

## 3. Protected
Rules the owner marked as binding (entries whose text carries the owner's label that they are binding) are never retired by an audit: a duplicate is merged into one entry with every clause kept, and a contradiction between two binding rules goes to the owner as one decision. Rulings recorded only in memory are proposed for a decision record first, then a pointer.

## 4. Write the findings
One five-part block per finding with its M-id and goal-alignment line. Group as the output shape says. Never quote a secret, a phone number or an e-mail address from memory into the output.

## 5. Approval and applying
- Apply only ids ruled under the approval rule in HARNESS.md §11 "Harness audit" and listed in the slice's rulings file.
- Before any entry is reduced to a pointer, merged or retired, copy it whole to the archive folder the ruling names (one subfolder per memory folder); an entry another session is writing keeps its last dated section verbatim under the pointer.
- Update each index line so it still names every kept entry; an index never links a missing file.
- One ledger line per applied id in the slice's notes.md (entry → change, or "pointer to `<home>`").

## 6. Verify, then the fresh-session check
- Every index link resolves; every pointer names an existing repository file; every binding rule's clauses are still present somewhere (grep each clause).
- Run the cold-start skill in a fresh session started in the affected folder; no improvement is claimed until it passes. Set the `audit:` line in Mandate's docs/README.md (lint ST7; HARNESS.md §11 "Harness audit").
