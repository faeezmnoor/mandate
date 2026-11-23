# Finding form (all three harness audits)

The single source of truth for the finding form; audit-instructions, audit-skills and audit-memory all use it.

## Id
Part letter and two digits, numbered in the order written, never reused within a report: `A01…` instructions, `S01…` skills and agents, `M01…` memory.

## The five parts (one block per finding)
1. **Source and scope.** The file and line range (`path:start–end`), and who it reaches: every session, one repository, one role, one folder.
2. **Finding.** One or two sentences: what the text says or does, and what is true instead.
3. **Evidence and provenance.** What was read or run, quoted where short, each item tagged *observed* (read on disk, run, seen in this session) or *inferred* (reasoned from what was read). A finding with only inferred evidence takes the decision Test, not Retire.
4. **Decision.** One of Keep · Rewrite (or Clarify) · Move · Test · Retire, then Confidence (high, medium, low) · Risk of the change (low, medium, high) · Priority (P0 wrong now and read every session; P1 wrong now; P2 costs tokens or attention; P3 tidy).
5. **Proposed change or test.** The exact replacement text, the move (from → to, and which file becomes the single source of truth), or the test to run and what each outcome means. A Retire names where the protected behaviour still lives, or why none is needed.

## Goal-alignment line (every finding)
`Serves: <requirement ids from FOUNDATIONS.md §6, and goals G1–G7 of its §5 where one applies> · weakens: none` — or the finding is recorded as **REJECTED** with the goal whose pass test it would loosen. Changes that tighten a goal's test (a new budget, a FAIL where a WARN was) go to the owner.

## Protected: never retired, and never rewritten in substance, by an audit
The list is HARNESS.md §11 "Harness audit"; this copy adds the detail an auditor needs. A wording correction to an owner-ruled text is a needs-the-owner finding.
- The goals G1 to G7 and their tests (FOUNDATIONS.md §5).
- Owner rulings: any decision record whose `decision-makers` names the owner as ruling (`the owner (ruled by owner)`) and the HARNESS.md text it rules. An orchestrator's rulings in a slice are not owner rulings.
- Rules the owner marked as binding, wherever they are kept (taste, communication, scope, public-name rules).
- The safety hooks and their refusals (scripts/hooks/).
- Lessons whose failure can still occur; a lesson is retired only when an artefact makes the failure impossible, and the finding names that artefact.
- Required formats (headers, MADR frontmatter, the verified line) and project knowledge no other file holds.

## The questions
- Each instruction: what exact behaviour should this change? Where should it apply? Does another file disagree (then which is the home)? Does the original problem still exist? Is it written in the present tense for something that does not exist?
- Each skill or agent: which requests does its description claim, and who else claims them? Does every path, host and tool it names exist? Is it still invoked by any workflow? What does its description cost every session?
- Each memory: is it still true? Which current file proves it? Is a repository file now the stronger home? Does it need a date or a review point?
