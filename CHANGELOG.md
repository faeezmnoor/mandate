<!-- layer: records · status: record · verified: 2026-11-24 -->
# Changelog

Notable changes to Mandate, in the form of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the reasons are in the decision records named. HARNESS.md §6 asks a repository for "one entry per merged slice, generated from the pull request"; Mandate's own work is planned and recorded outside this repository (decision 0005), so this file is written by hand for each release. The version heading names VERSION, as CI requires, with the date the release was prepared; a release is tagged `v` and its version once the owner approves it.

## 0.2.0 - 2026-11-29

The first release. Version 0.1.0 was never tagged; its entries are kept below.
Each list runs from the first work to this release, so a project that adopted an earlier build reads the Adopters must list for what it changes.

### Added
- Section 6 of docs/quick-start.md, "Upgrading", and an "Adopters must" list in each release's entry.
- A pull-request template and an issue template in .github/.
- Map rows in HARNESS.md §2 for docs/workflow-references.md and docs/workflow-models.md.
- The rules: FOUNDATIONS.md, version 0.7.0 (purpose, glossary, goals and ranked tenets), and HARNESS.md, the operating rules, in which each rule cites the requirement it implements (decisions 0002 and 0006).
- The Claude Code plugin: nine shared roles, fourteen skills and four hooks (block-dangerous-git, the dispatch guard, the Stop hook and the version notice).
- mandate-check, a lint of 54 rules, each with a fixture it must fail or warn on, bundled as one file that each adopting repository copies (decision 0001).
- gate-check, the generators, the scaffold and the templates an adopting repository starts from.
- scripts/retired-names.test.ts, which fails when a tracked file uses a name that decision 0007 retired.
- The rules page, scripts/RULES.md: Mandate's rules in one page for an agent without the plugin, built into dist/RULES.md with its version and vendored as `.mandate/RULES.md`; scripts/rules-page.test.ts checks its budget, citations and rule ids.
- gate-check bundled as dist/gate-check.mjs and vendored as `.mandate/gate-check.mjs`, so a project stamps its own gate ledger without the plugin; its cases run on the source and on the bundle. Run under another runtime than Bun, it stops with exit 5 and says it needs Bun.
- scripts/placeholders.test.ts, which fails when a tracked Markdown file holds a placeholder such as `<id>` outside a code span, where a Markdown renderer would read it as an HTML tag and drop it.
- docs/anatomy.md, what a project is made of: the three layers, the files at each profile, who writes and reads each document, and who decides what; and docs/claude-code-and-models.md: what any tool can read and what needs Claude Code, working without the plugin, Claude Code's own features, and staying necessary as models improve.
- The public documents: README.md, docs/quick-start.md, the worked example in docs/example/unitconv, docs/architecture/overview.md, CREDITS.md, CONTRIBUTING.md and SECURITY.md; the MIT licence (decision 0003).
- A settings template, templates/.claude/settings.json, which the scaffold writes at every profile with the project's default branch filled in: `deny` refuses what no agent does in any project (a forced push, skipping hooks, merging past required checks, deleting a repository or changing who can see it, an agent editing the settings files) and `ask` puts each release action to the owner at a prompt (a push to the default branch, of every branch or of tags, publishing a package, a release or its files, a `gh api` call that names a write method). An existing settings file is kept, and the scaffold prints the rules it lacks; it never writes the file through a symbolic link, and writes a branch name only when it is plain (otherwise `main`, and says so). docs/permissions.md says what the rules miss and what each permission mode does to them.
- Rule H10: a template placeholder left unfilled warns once per file, and fails in AGENTS.md section 2 or STATE.md's Now section at Standard and Full once a slice is on record; only the templates' own tokens count (scripts/gen-template-tokens.ts writes the list).
- A decision brief template, docs/decisions/_brief.md: options with pros, cons and what follows, a recommendation, the council, an answer date and what happens if no answer comes.
- The deliver skill's "At the Minimal profile" section: one written path for a project at the smallest size, with the read-only dispatch form for its challenger and reviewer, and the CLOSE steps the bookkeeping skill marks for Minimal.
- Fixtures ST7-minimal-missing-warn, S1-standard-ui-words-warn, ST2-unborn-warn and ST2-unborn; scripts/scaffold-paths.test.ts, scripts/scaffold-links.test.ts, scripts/scaffold-refusals.test.ts and scripts/profile-warns.test.ts.
- The notes template's sections for the orchestrator's decisions, the pre-flight and owner gate lines and the dispatch costs; the gates template's sentence for a slice with an irreversible action; one form for the report to the owner (skills/deliver/references/briefs.md).
- The challenger's history scan before a repository is made public: six case-insensitive patterns over the lines every branch's changes added and over every commit message, then the commit addresses; an address of the two exact no-reply forms (`noreply@` or `no-reply@` a host, as on an agent's attribution trailer, and GitHub's users.noreply.github.com) is not counted, and an address that only holds the word is.
- Rule A4: a local agent that is not declared, or a declared specialist without its file, warns at Standard and Full.
- A SessionStart hook, the version notice: when a project's `.mandate/` copies are older than the plugin, it tells the agent, which tells the person.
- fleet-check prints each repository's open owner items and its last cold-start test.
- scripts/history-scan.test.ts runs the challenger's history scan on a sample repository, a second branch included.
- scripts/version-list.test.ts, which fails when a line that states Mandate's current version differs from VERSION.
- scripts/lint-fifo.test.ts, which fails when the lint blocks on a named pipe in place of a file it reads.

### Changed
- The scaffold prints `updated`, never `kept`, for an existing file its generators rewrite (docs/README.md's generated blocks, the code map at Full, the schema page with a database), and `created` for one they write new.
- mandate-check reads only regular files: a named pipe or a device in place of a file it reads is read as empty, so a run cannot block on one.
- The cold-start skill asks four questions, the open slice's next step among them.
- Skills name the plugin's folder as `${CLAUDE_PLUGIN_ROOT}`, which Claude Code fills in.
- The new-project skill commits the scaffold on main as the first commit.
- HARNESS.md §12 names the tools of migration steps 2 and 4 and says how a repository upgrades; the quick start says where the user-level lines go.
- At Minimal, no measurements.csv and a fix branch cut from the default branch, as the pages now say.
- Decision 0009: FOUNDATIONS.md names no version of Mandate; the number is in VERSION.
- The version notice names the quick start's upgrading section.
- Rule S1 reads the declared Visibility: no LICENSE warning for a private repository. Rule S2 also fails a retired name directly under docs/. Rule ST4 warns when STATE.md's owner-items count differs from the queue. At CLOSE a moved slice's files get the records header, and rule S4 warns on a record whose layer is not records.
- A Minimal scaffold's AGENTS.md and CLAUDE.md name no file the profile lacks, and its AGENTS.md header carries the harness-audit line; rule ST7 warns at Minimal when that line is missing.
- A Standard project with a user interface gets docs/design/words.md, and rule S1 warns while it is missing; viewports are declared in DESIGN.md's Layout only.
- Neither the scaffold nor a generator writes through a symbolic link below the target; each prints `refused` and writes nothing there. A file with a second hard link is not replaced, a workflow reached through a link is not read, and the lint is not run through a linked `.mandate` or `.mandate/mandate-check.mjs`.
- A scaffold run after `git init`, with nothing committed, lints 0 FAIL: rule ST2 warns until the first commit's hash replaces 0000000.
- Rule K2's owner warning cites `.mandate/RULES.md` section 4; rule H10's warning says to replace each placeholder or delete the line; option B of the decision brief template has the same lines as option A.
- A reviewer commits nothing: the orchestrator commits the review file and copies its verdict line into notes.md; the workflow template's roster heading is now Roles, with a core path and the owner's weekly time budget.
- Rule K2 lets a brief that declares `waits-on: the owner (OQ-NN)` wait, warning that the work it blocks waits for the ruling; HARNESS.md §6 "No answer" says no agent decides in the owner's place.
- The scaffold writes decision 0001 accepted and ruled by the owner when given the stack, and leaves the dates of the two decision templates for the copy to fill; a scaffold committed once lints 0 FAIL, since rule ST2 warns on the scaffold's verified line while HEAD has no parent.
- The dispatch guard refuses a brief holding only a comment over several lines, and a Goal that is the template's placeholder followed by a full stop.
- Mandate's names follow the field's vocabulary: HARNESS.md, mandate-check, `.mandate/`, the profile, the State rules ST1 to ST7 and the roster; it describes itself in the opening the owner approved on 2026-11-24 (decision 0007, accepted).
- The scaffold vendors four files into `.mandate/`; rule S9 fails a vendored bundle without the rules page or gate-check beside it at its version, and warns when AGENTS.md does not point to the rules page.
- The dispatch guard finds a relative brief path in the other worktrees of the session's own repository, examines every copy, and refuses a brief that is still the unfilled template (its own title line or goal) or empty.
- Intake: the orchestrator creates the slice's worktree and commits the brief first; the bookkeeper then commits the roadmap Now row on the slice branch. The brief carries a `Status:` line, which the bookkeeper sets to `Status: CLOSED` at CLOSE, and slice 001 is the brief the scaffold wrote. The next slice id also counts the `slice/*` branches that `git branch --all` lists after `git fetch`, so while slice 001 is open on its branch every later piece of work takes the next free number.
- STATE.md's Owner items line gives the number of open items and the most urgent one; docs/README.md says Visibility is a declared setting.
- FOUNDATIONS.md 0.7.0 carries the positioning the owner approved: the structure in the purpose, Claude Code for the plugin, goal G1 for any agent or AI model, the new goal G8 (decisions follow the decision rights), and the non-goals and glossary rows a newcomer needs (decision 0008). "Planted" is in use again, for a fault planted on purpose; decision 0007 is amended.
- README.md opens with the text the owner approved and amended on 2026-11-24; both plugin manifests carry its first two sentences. A table says, for each of its seven points, what a script or hook enforces and what the agent is only told to do, with the files, rules and limits listed beneath; both diagrams are in plain words; "What it costs you" replaces "What you accept" (decision 0007).
- agents/search.md's description no longer says what the agent starts with, which differs by role; the plugin's always-on estimate is re-measured with it. The roadmap's second-tool item reads "a recorded handover test in a second tool".
- docs/architecture/overview.md points to the glossary for the guides, guards and sensors, to HARNESS.md §10 for the dispatch guard's accepted forms, and to SECURITY.md for what the hygiene rules report.
- HARNESS.md and scripts/README-lint.md say what each check does as its code does it: rule K4 fails a generated document without its header and warns when one is stale; rule S3 skips records, whose headers rule H3 checks, and rule S4 warns on a record whose layer is not records; the staleness limits of knowledge files, the overview and runbooks, and the frozen-file rule, are instructed and have no check.
- HARNESS.md: the epic note, strategy/ and .mandate/ in the file map; the machine-made design habits as rules, with a departure from the design rules needing a decision ruled by the owner; a release waits for the owner at every profile, as the deliver and new-project skills now say; the generated table of roles is the role list.
- The DESIGN.md template lists the machine-made design habits as don'ts; all three copies of the brief template carry the same open-questions columns; HARNESS.md says gen-schema reads Drizzle schema files and Supabase migrations only, and that gen-code-map's --check compares only the part above its activity section.
- The brief template, HARNESS.md §7 and the planner give each open question its options and what it blocks; the review checklist gains two lesson themes and a search of the lessons register; the quick start, CONTRIBUTING.md and the roadmap explain ideas from the earlier rules that no page explained; decision 0007 is accepted.
- README.md says you approve each release at every profile, in the list of profiles, the workflow diagram and its description in words; the qa role, which checks the running product, stays at the full profile. The new-project skill describes the full profile in the words of HARNESS.md §3.

### Adopters must (a project that adopted a build of 0.1.0)
- Copy the four files of dist/ into `.mandate/` together (rule S9 fails a rules page or gate script missing or of another version).
- Rename what decision 0007 lists under its consequences if the project still uses an old name: the vendored folder becomes `.mandate/`, the AGENTS.md header key `mandate:` and the docs/README.md declaration `Harness:` (the lint keeps no alias: rule S3 fails the old header and rule S6 the old declaration).
- Point to `.mandate/RULES.md` in AGENTS.md section 7 (S9 warns without it).
- Add to `.claude/settings.json` every rule of templates/.claude/settings.json it lacks, with your default branch (docs/permissions.md); `jq -r '.permissions.deny[], .permissions.ask[]'` on each of the two files lists its rules to compare, and the template's rules name `main` where yours name your default branch.
- Write STATE.md's Owner items line as the template does (ST4 warns when its number differs from the queue).
- Retire a HANDOVER.md, workflow-state.md, AGENT_TEAM.md, risky_areas.md or gates.md, in any letter case, kept directly under docs/ (S2 fails): move what it still says to its canonical file first (HARNESS.md §12, steps 3 and 5), then archive it as `docs/_archive/<yyyy-mm>/<original path>` (HARNESS.md §11, "Archiving a file") with a row in docs/_archive/index.md (H7) and re-point every link to it (H2).
- Replace any template placeholder left in AGENTS.md section 2 or STATE.md's Now section (H10 fails there at Standard and Full).
- Copy templates/docs/decisions/_brief.md to docs/decisions/, and from templates/docs/slices/_template/ take the brief's `Status:` line, the notes sections "Orchestrator decisions", "Pre-flight and owner gates" and "Dispatch costs", and the gates sentence for a slice with an irreversible action; `git diff --no-index ../mandate/templates/<file> <file>` shows what one of your files lacks.
- In docs/workflow.md, take from templates/docs/workflow.md the opening line that names `.mandate/RULES.md`, the heading "Roles" in place of "Roster", the Core path and Owner time budget lines, and the Irreversible actions section that lists the release actions as asked.
- In docs/README.md, take from templates/docs/README.md the sentence under the declaration line on Visibility and the map row for `.mandate/RULES.md`.
- Expect the new rows, which warn and do not fail: rule S4 on each file under docs/records/ whose header names a layer other than records (from 11 to 169 in each of the three projects measured; set the header to `layer: records · status: record` on each, now or in later work), rule H10 on each file that still holds a template placeholder (one in the three; replace it or delete the line), rule A4 on each local agent that is not declared (3 to 9 in each; declare it under `specialists:` in docs/workflow.md, or delete it), and, at Minimal, rule ST7 while the AGENTS.md header lacks the harness-audit line. A private project no longer gets the LICENSE warning of rule S1.
