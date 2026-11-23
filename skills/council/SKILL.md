---
name: council
description: "Convenes a council in a repository that uses Mandate: when it is required, how independent advisors, a devil's advocate and a chair deliberate, and where the verdict is filed. Use for 'council this' or 'pressure-test this plan', and at any profile for a plan spanning several slices, a technology or vendor choice, a decision that is hard to reverse, or anything the owner will rule on. Not for a decision T2.3 does not list."
---
# council

Implements: T2.3, T2.4, T2.5, T1.2 (FOUNDATIONS.md).

The orchestrator convenes a council, at every profile, for each decision T2.3 lists: a plan spanning several slices (an epic note is one), a technology or vendor choice, a decision that is hard to reverse, and anything the owner will be asked to rule on. It convenes none for any other decision.

A council recommends; it never settles a question of direction or money, and it never states a fact about the owner or the market that no source states.

Advisors who read the same material count as one opinion, whatever their reasoning methods. Where independence matters (a technology or vendor choice, or anything the owner will rule on), the orchestrator gives each advisor a different body of evidence beside the artefact: for example the code and its history to one, the decision records and lessons to another, and external sources that the advisor searches for itself to a third. The chair states in the verdict when the advisors' agreement rests on one shared body of material.

Model tiers: advisors on tier B (tier A for a tier A artefact); the devil's advocate and the chair on tier A. Every role is a separate dispatch with its own context; no role sees another's answer before it has written its own, except as stated below.

## How the council runs
1. **Advisors (three to five), independent.** Each receives the artefact path and line ranges, never a summary or the orchestrator's framing, its own body of evidence where independence matters (above), and one reasoning method that no other advisor has, so their answers differ for a stated reason. Methods to assign, one each:
   - First principles: what must be true for this to work, and is each of those things true here?
   - Failure first: assume it has failed a year from now; name the most likely causes and the earliest sign of each.
   - The people affected: what the owner, the users and the agents who build on it will each meet, step by step.
   - Cost and reversibility: what it spends, what it locks in, and what undoing it would take.
   - Precedent: what comparable systems or earlier decisions did in this situation, and what followed.
   Each advisor returns a position (APPROVE, REVISE or BLOCK), its reasons with file and line, and the one fact that would change its mind.
2. **Devil's advocate, after the advisors.** It reads every advisor's answer, states the answer the council is converging on, and builds the strongest case against it, including a better alternative when one exists. It is never skipped, and least of all when the advisors agree.
3. **Chair, last.** It reads the artefact, every advisor's answer and the devil's advocate's case. For each point where they disagree it writes a mediating assessment: what each side claims, which evidence decides it, and which side that evidence favours, or what check would decide it if the evidence is not there yet. It does not count votes or average positions. It ends with the verdict and the changes the artefact needs, each tied to the assessment that requires it.

## Filing
The verdict to `docs/records/reviews/<id>-<slug>-council.md`; one line `COUNCIL: APPROVE|REVISE|BLOCK` appended to the slice's notes.md or the epic note; objections that changed the artefact are listed in the artefact's revision note, never pasted whole into spec.md or plan.md.
