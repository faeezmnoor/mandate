<!-- layer: records · status: living (while open) · verified: YYYY-MM-DD -->
# <id> · adopt-mandate — gate ledger
<!-- The rules below are Mandate's migration lessons, stated in full (HARNESS.md §12); lesson ids are per repository, so none is cited. Hygiene gates scan every tracked Markdown file. Contact values found in code are reported to the owner, not edited. Gate commands run under `bash -c`, never `sh -c`. A frozen-content gate counts only removals not listed in notes.md as redactions or headers. Add `.mandate/**` to the project's linter ignore lists before running the full verification command. -->
| Gate | CHECK | EXPECT | EVIDENCE |
| --- | --- | --- | --- |
| G1 | `bun .mandate/mandate-check.mjs .` | exit 0 | |
| G2 | `<the AGENTS.md §2 full verification command>` | exit 0 | |
<!-- For test runners that print after the summary, read the result anywhere: sh -c "<cmd> 2>&1 | grep -q '^OK'" (never tail -1). -->
| G3 | `sh -c "test -e AGENTS.md && test -e STATE.md && test -z \"$(git ls-files '*.md' '.github/**' '.claude/**' \| xargs grep -lI -e /Us[e]rs/ -e /ho[m]e/)\""` | exit 0 | |
| G4 | `sh -c "test -e AGENTS.md && test -z \"$(git ls-files '*.md' '.github/**' '.claude/**' \| xargs grep -lIi <owner-name-pattern-with-a-bracketed-letter>)\""` | exit 0 | |
| G5 | `sh -c "test -z \"$(git ls-files '*.md' \| xargs grep -lIE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[a-z]{2,}' \| xargs grep -LE 'example\\.com\|\\[redacted\\]')\""` | exit 0 | |
| G6 | `sh -c "! grep -rIlE '(secret|token|password|webhook)[^\n]{0,20}[:=][^\n]{0,6}[A-Za-z0-9_-]{16,}' AGENTS.md CLAUDE.md STATE.md docs .github"` | exit 0 | |
- A gate over a register (lessons, decisions, index rows) asserts the exact expected set: the count, the ids the source must have produced, and every id another file cites; a floor such as "at least N" cannot fail. When a gate reads a pattern from the environment (such as the owner-name pattern), export it before running gate-check, and raise `GATE_CHECK_TIMEOUT_MS` when a gate runs drills.
- Every mandate-check count names the bundle version that produced it. Harness-path gates compare against the baseline commit and skip `*.test.*`; step 2 of the migration lists reads built with `join(root, 'docs', …)` that no grep sees. An e-mail address gate skips text after `://`, as rule H4 does, and the `git@` SSH form, which H4 flags.
- A changed-files allow-list gate lists `git diff --name-only <base> -- <paths>` AND `git ls-files --others --exclude-standard -- <paths>`. Verbatim-text gates hash the extracted lines against a committed sha256 instead of grepping keywords; a keyword or count gate is marked weak in the notes so the reviewer reads every hunk. The secrets gate carries the vendor shapes in Mandate's scripts/README-lint.md (Hygiene, secret-shaped values) plus the project's own key shapes (for example a cloud provider's API keys or a database service-role token).
- Before any branch protection: list every workflow that pushes to the branch and settle with the owner how each may write. After the merge, read the next scheduled run of every workflow.

