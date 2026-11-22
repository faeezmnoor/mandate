---
status: accepted
date: 2026-11-22
decision-makers: the maintainer
---
<!-- layer: knowledge · status: frozen once accepted · verified: 2026-11-22 · budget: 80 lines -->
# FOUNDATIONS.md cites the sections of STANDARD.md as "STANDARD.md §N"

## Context and problem statement
Decision 0002 made FOUNDATIONS.md section 1 of the standard and kept the numbers of STANDARD.md's sections 2 to 13. FOUNDATIONS.md refers both to its own sections (1, 2, 6 and 9) and to sections of STANDARD.md (3, 4, 7 and 10 to 13) with the same words, "section N". A reader cannot tell from the words which file a reference points into, so "section 2" in T10.2 could be read as STANDARD.md's section on layers. This breaks T10.2, which requires every term to be defined once and used with one meaning. FOUNDATIONS.md changes only by a decision of the maintainer (its section 9), so the fix needs this record.

## Considered options
- A. In FOUNDATIONS.md, every reference to a section of STANDARD.md becomes "STANDARD.md §N"; references to its own sections stay "section N". The version becomes 0.5.1.
- B. Add a sentence to STANDARD.md's reading line that lists which section numbers in FOUNDATIONS.md belong to which file, and leave FOUNDATIONS.md unchanged.
- C. Renumber STANDARD.md so that its sections do not share numbers with FOUNDATIONS.md.

## Decision outcome
A. Each reference then names its file, so no reader has to consult a table to resolve it. The change touches only the twelve references to STANDARD.md sections and the version line, and no requirement, term or tenet. STANDARD.md's reading line says that section 1 of the standard is FOUNDATIONS.md and that sections 2 to 13 are in STANDARD.md. This decision serves T10.2.

## Consequences
- Good: every section reference in FOUNDATIONS.md resolves to one file without a lookup.
- Good: STANDARD.md keeps its section numbers, so links into it stay valid.
- Bad: FOUNDATIONS.md differs from the 0.5 text in its section references, so it is not word for word that text.
- Decision 0002 stands, except that FOUNDATIONS.md is not kept word for word: its references to STANDARD.md name the file.
