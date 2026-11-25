# Builder brief
Role: builder for `<id>-<slug>`. Tier: <A|B|C> because `<reason>`. Model: `<model>`.
Worktree: `<path>`. Branch: `<name>`. Base: `<commit>`.
Read first (only these): `docs/slices/<id>-<slug>/brief.md`; `<file>:<lines>` …
Do: `<three to six lines>`. Do not: `<out of scope>`. Stop and report if `<condition>`.
Rules: gates first; failing test first; one commit per green; seed a defect per new check; reuse ladder; pre-review checklist.
Final gates: full verification exits 0 at the final commit. Never: deploy, push, merge, read secrets, paid services.
Report in the fixed format, under 300 words.

# Reviewer brief
Role: reviewer (`<review-lane>`) for `<id>-<slug>`. You did not build this. Model: `<not weaker than builder>`.
Worktree: `<path>`. Range: `<base>..<head>`.
Read first (only these): `docs/slices/<id>-<slug>/brief.md`; the diff and the files it touches; notes.md "Builder decisions".
Check, in priority order: `<three to six points>`. Seed at least six defects; restore each. Return a delete list.
Write `docs/records/reviews/<id>-<slug>-<review-lane>.md` with exactly one `VERDICT: APPROVE|BLOCK` line; the orchestrator commits it. Never: deploy, push, merge, fix.
Report in the fixed format, under 300 words.

# Report to the owner (after CLOSE, at every profile)
One message, the answer first: What merged (the pull request's address) · What changed for the owner, in plain words · Decisions I made: each line of notes.md "Orchestrator decisions" (Minimal: the pull request description), with its reason and how to reverse it · Waiting on the owner: the open items of docs/OWNER-QUEUE.md (Minimal: STATE.md), most urgent first, each with its decision page's address · Measurements: tokens by role and fix rounds, from notes.md "Dispatch costs" (Minimal: the pull request description).

# Builder report format (each other role's form is in its agent file)
Verdict · Commits · Gates met/total; unmet and why · Findings (severity file:line one line) · Decisions I made (verified/inferred) · Needs the owner.
