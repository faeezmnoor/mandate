<!-- layer: knowledge · status: living · verified: 2026-11-23 -->
# After the scaffold

## What the script wrote
- Minimal: README.md, AGENTS.md, CLAUDE.md, STATE.md, `.claude/settings.json` (the permission rules, docs/permissions.md), `.mandate/` (the four files of the plugin's dist/, all of one version: the lint `mandate-check.mjs`, the gate script `gate-check.mjs`, the rules page `RULES.md` and `VERSION`), `.github/workflows/ci.yml`. No LICENSE (the owner chooses).
- Standard: plus CHANGELOG.md, docs/ (README, OWNER-QUEUE, roadmap, workflow, inbox, lessons, product/brief, architecture/overview, _archive/index, decisions/_template, the decision brief template decisions/_brief.md (both with their dates left for the copy to fill) and 0001-stack (accepted and ruled by the owner with `--stack`, else proposed and waiting on the stack answer), records/.gitkeep, slices/.gitkeep, slices/_template/), `.claude/rules/README.md`, slice `001-<slug>` with its brief unfilled at `Status: INTAKE`, which the first piece of work fills (the dispatch guard refuses it until then); DESIGN.md and docs/design/words.md when UI is yes; docs/architecture/schema.md when DB is yes.
- Full: plus docs/runbooks/_template.md, docs/architecture/code-map.md, and with UI yes docs/product/flows.md and docs/design/*.
- Generated blocks (decision index, roster) are filled by the generators; schema.md and code-map.md are header-only placeholders (`generated: ... @ 0000000`) until a generator has a source: run gen-schema after the first migration and gen-code-map after the first code, from the plugin's scripts/.
- The STATE.md verified line carries `0000000` until step 5; before the first commit and on it the lint reports an ST2 WARN, and from the second commit an ST2 FAIL, until that line is rewritten. That is expected and is the reason step 5 exists.

## When the script cannot finish
- Exit 2: bad arguments, or one of the four files missing from the plugin's dist/ (nothing is written then); fix the call or rebuild dist/.
- Exit 1: the lint FAILs on an empty target after scaffolding; that is a defect in templates/ or the script. Do not patch the generated files around it; report the rule id, file and line.
- A repository with an existing ci.yml: the mandate-check job is appended when `jobs:` is the last key, else the script prints the block for you to place under `jobs:`.
- A path printed `refused`: a symbolic link lies on the way to that file, or the file has a second hard link; the script wrote nothing through it. Replace the link, or give the file a copy of its own, and run the script again. A refused `.mandate` also means the lint was not run. Not covered: a folder that another program swaps for a link while the script runs.

## Branch protection (needs `gh`, admin on the repository)
Read the job names from the first run: `gh run list --workflow ci.yml --limit 1` then `gh run view <id> --json jobs --jq '.jobs[].name'`. Then:
```
gh api -X PUT repos/<owner>/<repo>/branches/<default>/protection --input - <<'JSON'
{"required_status_checks":{"strict":true,"contexts":["mandate-check","build"]},"enforce_admins":true,"required_pull_request_reviews":{"required_approving_review_count":0},"restrictions":null}
JSON
```
This sets the three settings of HARNESS.md §11: a pull request before merging, the checks, and no bypassing (`enforce_admins`). Private repositories on a free plan cannot be protected; say so and record it as an owner item. GitHub marks the `contexts` field as closing down in favour of `checks`, and still accepts it; if the call is refused for that field, set the same checks in the repository's branch settings.

## Verified line
`git fetch origin` then `git merge-base origin/<default> HEAD`; confirm with `git merge-base --is-ancestor <sha> origin/<default>`. With no remote yet, use the first commit's sha and rewrite the line at the first merge.
