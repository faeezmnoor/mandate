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
Write `docs/records/reviews/<id>-<slug>-<review-lane>.md` with exactly one line `VERDICT: APPROVE|BLOCK`. Never: deploy, push, merge, fix.
Report in the fixed format, under 300 words.

# Builder report format (each other role's form is in its agent file)
Verdict · Commits · Gates met/total; unmet and why · Findings (severity file:line one line) · Decisions I made (verified/inferred) · Needs the owner.
