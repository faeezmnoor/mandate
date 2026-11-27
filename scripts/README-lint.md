# mandate-check: the rule detail

This file holds the detail of every rule beside the code and fixtures it describes, so HARNESS.md §11 keeps one line per group. When a rule changes, this file, the code under scripts/lib/ and the fixture under `scripts/fixtures/<rule-id>/` change in the same pull request; HARNESS.md §11 changes only when a group's intent changes. Rule ids map to HARNESS.md sections in scripts/lib/common.ts (RULES), and to the requirements of FOUNDATIONS.md in the table below. The State rules ST1 to ST7 are rule ids of this check, not tenets.

## Rule ids and the requirements they enforce

| Rule | Checks | Requirement |
| --- | --- | --- |
| S1 | required files by profile and by the UI and DB flags; at Standard with UI, a WARN while docs/design/words.md is missing; a WARN for a missing LICENSE unless docs/README.md declares Visibility: private | T8.1 |
| S2 | no retired path: the retired names at the root or directly under docs/, in any letter case, and docs/backlog.md | T6.2, T8.1 |
| S3 | header comment present and valid; STATE.md has a verified date | T6.1, T8.1 |
| S4 | the layer matches the file's place; under docs/records/ a WARN when the layer is not records (docs/_archive/ is not read) | T6.2 |
| S5 | declared Mandate version within one minor of the plugin | T8.4 |
| S6 | the declaration line of docs/README.md parses | T8.1, T8.4 |
| S7 | docs/README.md and the AGENTS.md header agree | T6.2, T8.4 |
| S8 | a profile is declared | T8.1 |
| S9 | the vendored bundle's version is within one minor of the declared version; beside it, `.mandate/RULES.md` and `.mandate/gate-check.mjs` are present and carry the bundle's own version (FAIL), and AGENTS.md names `.mandate/RULES.md` (WARN) | T8.4 |
| B1 | line budgets of the file map | T7.1 |
| B2 | the AGENTS.md header comment within 3 lines | T7.1 |
| B3 | STATE.md section budgets | T6.1, T7.1 |
| B4 | unscoped rule files total at most 50 lines | T7.1 |
| B5 | the read-first chain within 600 lines | T7.1 |
| B6 | product brief and architecture overview section budgets | T7.1 |
| B7 | no unclosed code fence (WARN) | T7.1 |
| B8 | no read-first line over 600 characters | T7.1 |
| B9 | the read-first chain within 6,000 words | T7.1 |
| E1 | AGENTS.md's eight numbered sections in order | T6.1, T8.1 |
| E2 | required AGENTS.md sections are not empty | T6.1 |
| E3 | no Claude-only term in AGENTS.md | T8.3 |
| E4 | CLAUDE.md starts with @AGENTS.md | T6.2, T8.3 |
| E5 | nested AGENTS.md only in a package folder, within 40 lines | T6.2, T7.1 |
| E6 | AGENTS.md §2 holds one full verification command | T5.4 |
| ST1 | the STATE.md verified line parses | T6.1, T5.1 |
| ST2 | the verified commit exists and is within 20 commits of the default branch, which the rule looks for in this order: origin/main, backup/main, the target of a remote HEAD; HEAD when none exists. The line the scaffold writes (`0000000`, "by scaffold, nothing committed yet") warns instead while nothing is committed or HEAD has no parent, in a clone that is not shallow, so a scaffold committed once lints 0 FAIL | T6.1, T5.1 |
| ST3 | the verified date is within 14 days of HEAD | T6.1, T9.3 |
| ST4 | at Standard and Full, STATE.md's Owner items section holds only lines that name docs/OWNER-QUEUE.md; a WARN when the number on that line ("none open" is 0) differs from the queue's rows | T6.2 |
| ST5 | every owner-queue row has a Markdown link in its Decision page column (a relative path to the proposed decision record, or a URL in a private repository; H2 fails a relative link to a missing file) and none is struck through | T1.2, T1.5 |
| ST6 | the inbox is empty on a CLOSE commit | T6.3 |
| ST7 | the harness-audit line is present and not past due | T9.2, T9.3 |
| O1 | no second status section | T6.2 |
| O2 | no status prose in the roadmap | T6.2 |
| O3 | no verdict or council text in a spec or plan | T6.2, T7.2 |
| K1 | decision record frontmatter valid, decided by roles, not people | T1.5, T8.3 |
| K2 | no decision proposed for more than 30 days | T1.2, T9.3 |
| K3 | the decision index matches docs/decisions/ | T6.2 |
| K4 | a generated document carries `generated: <source> @ <commit>` (FAIL); rule K4 warns about schema.md and code-map.md when a migration or schema file was committed after that commit; a source declared beside it in docs/workflow.md and committed after it fails | T6.2 |
| K5 | runbooks carry their six sections | T4.3, T6.3 |
| A1 | no oversized local copy of a shared role or skill | T8.2 |
| A2 | a specialist within 80 lines (WARN) | T8.2, T7.1 |
| A3 | a local skill body within 150 lines (WARN) | T7.1, T7.4 |
| A4 | every local agent is a declared specialist or an override, and every declared specialist has its file (WARN) | T8.2 |
| H1 | no absolute home path | T4.5, T10.1 |
| H2 | no dead relative link | T6.2 |
| H3 | records and archive files carry a valid header | T7.2 |
| H4 | no e-mail address, in any repository (WARN in a pinned record of a private repository) | T4.5, T10.1 |
| H5 | no secret-shaped value | T4.5 |
| H6 | no owner name in a public repository or a shared plugin file | T4.5, T10.1 |
| H7 | archive files indexed once, and every index row exists | T7.2 |
| H8 | no phone number | T4.5 |
| H9 | no term from the deny-list | T4.5, T10.1 |
| H10 | no template placeholder left unfilled: a token whose exact text a template holds, in a canonical document, a proposed decision record or an open slice's brief.md; one WARN per file, and at Standard and Full, once docs/records/slices/ holds a tracked file, a FAIL for each line of AGENTS.md section 2 or STATE.md's Now section that holds one | T6.1, T8.5 |
| M1 | a migration's disposition table matches the tree | T6.4 |

## Groups

- Structure (every rule that walks the tree reads `git ls-files` when the project is a git repository, so an untracked or ignored file is invisible as in CI, and the disk walk when git is absent; required files by profile, with UI and DB adding files by profile as §2 states; at Standard with UI, a WARN while docs/design/words.md is missing; no retired paths; headers; version within one minor of the plugin; S9: a vendored `.mandate/mandate-check.mjs` bundle must carry a `mandate-check-version` within one minor of the declared version, and `.mandate/RULES.md` and `.mandate/gate-check.mjs` beside it must exist and carry exactly the bundle's version in their first lines; a WARN when AGENTS.md does not name `.mandate/RULES.md`)
- Budgets (every budget in §2, §5–§9; unscoped rules ≤ 50; chain ≤ 600)
- Entry file (the header line and eight numbered headings in order; required sections non-empty; no Claude-only terms; CLAUDE.md starts `@AGENTS.md`; nested files ≤ 40 in package folders only)
- State (verified line parses and is fresh; no owner items in STATE.md above Minimal; every OWNER-QUEUE row has a Markdown link to its decision brief, none struck through; inbox empty at CLOSE)
- Single source of truth (no second "## Now" or owner section outside STATE.md and docs/roadmap.md, whose Now lists work items by id; no status prose in roadmap; no verdicts or council text in spec or plan)
- (not yet built) Planning (Mermaid parses; cited F-ids exist; navigation paths changed without flows.md fails; open slice > 30 days warns; gates.md exists before code commits)
- Technical (rule K4 warns about schema.md and code-map.md when a migration or schema file was committed after their header's commit, and no rule counts commits; decision frontmatter valid, none proposed > 30 days (a decision with `waits-on: <text>` warns, naming it, instead; one whose `waits-on:` starts with "the owner" says the work it blocks waits for the ruling, and never tells an agent to decide); schema sources are drizzle/, supabase/migrations/, prisma/schema.prisma and migrations/, never a bare schema.ts; decision index matches; runbooks have six sections; no rule reads a runbook's last-run date)
- (not yet built) Design (DESIGN.md frontmatter valid; generated tokens equal frontmatter; every frontmatter component in components.md; UI literals resolve to words.md; the DESIGN.md frontmatters of one product's repositories equal; viewports declared)
- (built as A1–A4 below, in part) Agents and skills (no local file named like a shared role > 40 lines; specialists ≤ 80; skill bodies ≤ 150; no local duplicate of a shared skill; docs/workflow.md complete; EVIDENCE stamps script-stamped)
- Hygiene (scanning every tracked Markdown file, not only docs/: H1: no absolute home path (a path under `/Users` or `/home` that names a user folder) in any file this scan reads (fixture H1-guide: a Markdown file outside docs/ and the root canonical files); dead links (a WARN, not a FAIL, in a file under docs/_archive/ or docs/records/, which are never edited for a lint's sake); unreferenced archive files; records indexed; public repos free of owner names, e-mail addresses (except example.com, [redacted] and those docs/workflow.md declares under `public-emails:`), chat ids, secret-shaped values (a bare 64-hex value counts only beside secret, token, key, password, webhook or bearer on the same line and not beside sha256, sha512, hash, checksum or digest; and, as examples of vendor shapes, Expo push tokens `ExponentPushToken[...]`, Expo access tokens `eas_...`, Google API keys `AIza...`, fal keys `fal_...` and JWTs (`eyJ...`.`eyJ...`.signature), each matched as a whole token so a bare prefix in prose never fires; a connection string whose host is reserved, a test name or a single label, or whose password is three characters or fewer or whose user or host has a name part beginning fake, example or test, is an example, not a secret; an e-mail address in a file `pinned-records:` names is a WARN, not a FAIL, when docs/README.md declares `Visibility: private`), internal queues and decision links; one archive index row per archived file; H8, in every repository, public or private: no phone numbers in the one national mobile form the code ships with (`01x-xxx-xxxx`) or E.164 (`+` and 10 to 15 digits) unless written `[redacted phone]` or declared under `public-phones:`); H9, only when run as `mandate-check <root> --deny-list <file>`: the file (which may live outside the repository) holds one term per line, blank lines and lines starting with `#` ignored; H9 scans every file `git ls-files` lists in the root (every file under the root, except node_modules/ and dist/, when the root is not a repository or tracks nothing), scripts/fixtures/ included, and skips a file only when it both lacks a text extension (such as .md, .txt, .json, .ts or .sh) and holds a NUL byte in its first 8,000 bytes: a file with a text extension is always scanned, NUL or not, and a missing or unreadable entry is skipped (H1 to H8 still choose their files as before, skipping image, archive, font and video extensions only); every line containing a term as a whole word, in any case, FAILs with the file and line and the deny-list file's line number, never the term itself; an unreadable list file exits 2; without the option nothing is checked. Fixtures H9 and pass-H9 run against the committed sample list scripts/fixtures/H9.deny-list.txt. Because fixtures are scanned, passing that sample list against this repository reports the H9 fixture, the sample list itself and the tests that use its terms: that is correct behaviour, since a list names terms that must appear nowhere. H10: a placeholder is a token `<X>` (X up to 200 characters, starting with a letter or a digit) whose exact text one of Mandate's templates holds (scripts/lib/template-tokens.ts, which scripts/gen-template-tokens.ts writes from templates/); it counts in prose, or as the whole text of a code span, and never in an HTML comment, a fenced block, frontmatter or a link destination; an HTML element name, a token holding `=` or ending in `/`, an autolink, a token with `/` right beside it and a token joined to another by `-` or `.` never count. It reads AGENTS.md, CLAUDE.md, STATE.md, README.md, DESIGN.md, docs/README.md, docs/OWNER-QUEUE.md, docs/roadmap.md, docs/workflow.md, docs/inbox.md, docs/lessons.md, docs/product/, docs/architecture/overview.md, docs/design/, decision records with `status: proposed` and the brief.md of a slice that is not closed; never a path with a segment starting `_`, docs/records/ or docs/_archive/. At the Minimal profile it only warns.

## Rule detail added after the groups

- Budgets B8 (WARN before 2026-12-14, FAIL from it): a line over 600 characters in a read-first file (AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the current slice brief, unscoped `.claude/rules/*.md`). Without it, a file could stay within its line budget by using long lines. Fixtures B8 (HEAD dated 2026-12-14), B8-warn (2026-12-13) and pass-b8-600.
- Budgets B9 (WARN before 2026-12-14, FAIL from it): the read-first chain over 6,000 words. Fixtures B9 (2026-12-14), B9-warn (2026-12-13) and pass-b9-6000. The date is HEAD's commit date, else the clock, as for ST7; the switch date is fixed in the code (READ_FIRST_FAIL_FROM).
- Agents and skills A1: a project-local agent (`.claude/agents/<name>.md`) whose name, or whose name after stripping one project prefix up to the first hyphen, equals a shared role, or a project-local skill (`.claude/skills/<name>/SKILL.md`) whose name so compared equals a shared skill, and which is over 40 lines, FAILs at Standard and Full (WARN at Minimal), unless docs/workflow.md lists the name under `local-overrides:` (key and names in any case). Like is compared with like: a local skill `acme-qa` is not the qa role and a local agent `abc-review` is not the review skill. A local agent docs/workflow.md declares under `specialists:` (key and names in any case) is a specialist and never fires A1, with or without a prefix, unless the name is a shared role's own name (`builder`): a shared role cannot be declared a specialist, and that declaration FAILs A1 on its docs/workflow.md line, as a copy of the role over 40 lines does on its file; an undeclared one is compared like any local name, so an undeclared `release-qa` over 40 lines is an override of qa. Names are compared whole (`abc-builder` matches `builder`; `abc-builders` and `fix-passes` do not). Fixtures A1 (an unprefixed builder at 41 lines), A1-prefixed (abc-builder at 96), A1-skill (abc-deliver), A1-full (pqr-builder at Full profile), A1-minimal-warn; twins pass-a1-declared, pass-a1-40 (40 lines, and the lookalikes abc-builders, rebuilder, fix-passes) pass-a1-kinds (Full profile: skills acme-qa and abc-reviewer, agents abc-review, and the declared specialists release-qa and xyz-release-qa); fixture A1-specialist (an undeclared release-qa at 41 lines) with its twin pass-a1-specialist (the same agent declared under `specialists:`); fixture A1-specialist-shared (`builder` declared under `specialists:`, at 41 lines) with its twin pass-a1-specialist-lookalike (`builders`, not a shared role, declared the same way); scripts/agents-lint.test.ts asserts the twins report nothing for the rule and tests the case of `local-overrides:` and `specialists:`.
- State ST7: docs/README.md (Minimal: the first 12 lines of AGENTS.md, its header) may carry `audit: last YYYY-MM-DD · next YYYY-MM-DD` (`audit:` as a whole word). Missing, or unparsable: WARN. A `next` date before today (HEAD's commit date in a git repository, else the clock) warns for 30 days and fails after. Fixtures ST7 (31 days past), ST7-warn (30 days), ST7-oneday-warn, ST7-missing-warn, ST7-minimal-missing-warn, ST7-malformed-warn; twins pass-st7-current (due today), pass-st7-standard (future, with the lookalikes pre-audit and reaudit) and pass-minimal (a current line in the AGENTS.md header). The templates' docs/README.md carries the line, and at Minimal the scaffold keeps it in the AGENTS.md header; the scaffold sets the next date six months on.
- Hygiene H6 in the plugin repository (a root with .claude-plugin/plugin.json): in skills/, agents/ and templates/, which reach every project including public ones, a word that starts with a declared owner name (a handle built on it) FAILs whatever the visibility; elsewhere H6 keeps whole-word matching. Fixture H6-plugin (a handle in a skill); twin pass-h6-plugin (a mid-word lookalike in a skill, the handle outside the shared folders); scripts/agents-lint.test.ts shows the same handle does not fire without plugin.json.
- Declared examples: a folder docs/workflow.md names under `examples:` (folder paths, one per line or a bracketed list) holds a separate repository kept as an example, with its own STATE.md, roadmap and AGENTS.md. S3, S4, E5 and O1 skip every file below it, because those files belong to the example's root and mandate-check runs on the folder as its own root; the Hygiene rules (H1 to H9) and H2 still read it. A folder the declaration does not name is checked as before. Fixtures O1-example-undeclared (a `## Now` section in a folder beside the declared one) and pass-examples-declared (a nested AGENTS.md, STATE.md and roadmap in the declared folder).
- Agents and skills A2 (WARN): a local agent that is not an override (a specialist) over 80 lines. Fixtures A2-warn and pass-a2-80.
- Agents and skills A3 (WARN): a local skill whose body (the lines after the frontmatter) is over 150 lines. Fixtures A3-warn and pass-a3-150.
- Agents and skills A4 (WARN), Standard and Full: a `.claude/agents/<name>.md` that is not an override of a shared role (A1's name match) and is not listed under `specialists:` in docs/workflow.md, and a name under `specialists:` with no such file. Fixtures A4-undeclared-warn and A4-missing-warn.
- Not yet built in this group: no local duplicate of a shared skill by description; docs/workflow.md complete; EVIDENCE stamps script-stamped (today scripts/gate-check.ts exits 2, before it runs any CHECK, on an EVIDENCE entry that is not empty and not in the stamp form (a stamp typed by hand in that form is not detected), and on a slice/* branch the Stop hook refuses a gate whose entry is not a stamp of an ancestor commit).
- Plugin frontmatter: scripts/frontmatter.test.ts parses every agents/*.md and skills/*/SKILL.md frontmatter with a strict YAML parser and checks each skill description's length and that it holds at most one "Not for" clause and no "Do NOT use".

## Known gaps of the wording checks

The checks that read words find only the shapes listed here; anything else passes them, and a reviewer must look.
- E3 reads the root AGENTS.md only, not a nested one, and finds a slash followed by a lower-case word, "hook", "subagent" and the three Claude model names; any other word only Claude Code understands passes.
- H6 finds only the names docs/workflow.md declares under `owner-names:`; any other personal name passes, and so does a declared name in a file the scan does not read.
- H9 runs only with `--deny-list`, reads one line at a time and matches whole words, so a term inside a longer word or split across two lines passes.
- H10 never counts a template token that is an HTML element name: four do today, `<address>`, `<output>`, `<title>` and `<Object lifecycle>`. It counts only the templates' exact texts, so a placeholder a person invents, or one reworded, passes.
- K1 only warns about a `decision-makers` value shaped like a first and a last name.
- scripts/retired-names.test.ts reads file contents and not file names, and cannot list a retired synonym that is an ordinary word (its header lists them).
- scripts/placeholders.test.ts finds a placeholder a renderer drops, but does not count the cells of a table row.
- No check compares a sentence that says what a check does with the check's code: HARNESS.md and this file are kept true by review.
