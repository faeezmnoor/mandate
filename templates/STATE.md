# STATE — <project>
<!-- layer: state · status: living · budget: 80 lines -->
verified: YYYY-MM-DD at `<commit>` by <evidence: CI run #, full verification command, manual check>   <!-- written last; COMMIT is the merge-base with the default branch (HARNESS.md §6), never the branch head -->

## Now
<What is live · merged but not deployed · built but not merged. Each line with a commit or date. No adjectives.>

## Next
1. `<slice id>` — `<one line>` (waits on: <nothing | item>)
2. `<slice id>` — `<one line>`

## Blocked
- <what, by what, since when> (or "nothing")

## Direction in force
- `<one line>` (decision 00NN)

## Owner items
<Minimal profile: the items only the owner can do, most urgent first. Standard and Full, one line: "`<n>` open in docs/OWNER-QUEUE.md; most urgent: `<id> <title>`", or "none open in docs/OWNER-QUEUE.md".>

## Measurements
<!-- filled by the orchestrator at CLOSE from the harness figures; builders leave this table alone -->
| Slice | Builder tokens | Reviewer tokens | Fix rounds |
| --- | --- | --- | --- |
| `<id>` | `<n>` | `<n>` | `<n>` |
Owner minutes this week: `<n>`. Last cold-start test: <date, pass|fail>.
<!-- Source rule: facts come from `git log`, the unfiltered `gh run list --workflow <ci>.yml` or the PR checks on the exact head (never `--branch main`, which hides the pull-request runs), `gh pr list --state open`, and the project's ledgers; never from a retired document. -->
<!-- Read the run list of every workflow (not only CI) and the date of the last automated commit; read the dependency audit. -->

