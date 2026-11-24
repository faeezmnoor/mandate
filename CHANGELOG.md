<!-- layer: records · status: record · verified: 2026-11-24 -->
# Changelog

Notable changes to Mandate, in the form of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the reasons are in the decision records named. HARNESS.md §6 asks a repository for "one entry per merged slice, generated from the pull request"; Mandate's own work is planned and recorded outside this repository (decision 0005), so this file is written by hand for each release. The version heading names VERSION, as CI requires, and says Unreleased until the release is tagged.

## 0.1.0 - Unreleased

### Added
- The rules: FOUNDATIONS.md, version 0.7.0 (purpose, glossary, goals and ranked tenets), and HARNESS.md, the operating rules, in which each rule cites the requirement it implements (decisions 0002 and 0006).
- The Claude Code plugin: nine shared roles, fourteen skills and three hooks (block-dangerous-git, the dispatch guard and the Stop hook).
- mandate-check, a lint of 52 rules, each with a fixture it must fail or warn on, bundled as one file that each adopting repository copies (decision 0001).
- gate-check, the generators, the scaffold and the templates an adopting repository starts from.
- scripts/retired-names.test.ts, which fails when a tracked file uses a name that decision 0007 retired.
- The rules page, scripts/RULES.md: Mandate's rules in one page for an agent without the plugin, built into dist/RULES.md with its version and vendored as `.mandate/RULES.md`; scripts/rules-page.test.ts checks its budget, citations and rule ids.
- gate-check bundled as dist/gate-check.mjs and vendored as `.mandate/gate-check.mjs`, so a project stamps its own gate ledger without the plugin; its cases run on the source and on the bundle. Run under another runtime than Bun, it stops with exit 5 and says it needs Bun.
- scripts/placeholders.test.ts, which fails when a tracked Markdown file holds a placeholder such as `<id>` outside a code span, where a Markdown renderer would read it as an HTML tag and drop it.
- docs/anatomy.md, what a project is made of: the three layers, the files at each profile, who writes and reads each document, and who decides what; and docs/claude-code-and-models.md: what any tool can read and what needs Claude Code, working without the plugin, Claude Code's own features, and staying necessary as models improve.
- The public documents: README.md, docs/quick-start.md, the worked example in docs/example/unitconv, docs/architecture/overview.md, CREDITS.md, CONTRIBUTING.md and SECURITY.md; the MIT licence (decision 0003).

### Changed
- Mandate's names follow the field's vocabulary: HARNESS.md, mandate-check, `.mandate/`, the profile, the State rules ST1 to ST7 and the roster; it describes itself in the opening the owner approved on 2026-11-24 (decision 0007, accepted).
- A repository that adopted an earlier build renames what decision 0007 lists under its consequences.
- The scaffold vendors four files into `.mandate/`; rule S9 fails a vendored bundle without the rules page or gate-check beside it at its version, and warns when AGENTS.md does not point to the rules page.
- The dispatch guard finds a relative brief path in the other worktrees of the session's own repository, examines every copy, and refuses a brief that is still the unfilled template (its own title line or goal) or empty.
- Intake: the orchestrator creates the slice's worktree and commits the brief first; the bookkeeper then commits the roadmap Now row on the slice branch. The brief carries a `Status:` line, which the bookkeeper sets to `Status: CLOSED` at CLOSE, and slice 001 is the brief the scaffold wrote. The next slice id also counts the `slice/*` branches that `git branch --all` lists after `git fetch`, so while slice 001 is open on its branch the next piece of work takes 002.
- STATE.md's Owner items line gives the number of open items and the most urgent one; docs/README.md says Visibility is a declared setting.
- FOUNDATIONS.md 0.7.0 carries the positioning the owner approved: the structure in the purpose, Claude Code for the plugin, goal G1 for any agent or AI model, the new goal G8 (decisions follow the decision rights), and the non-goals and glossary rows a newcomer needs (decision 0008). "Planted" is in use again, for a fault planted on purpose; decision 0007 is amended.
- README.md opens with the text the owner approved and amended on 2026-11-24; both plugin manifests carry its first two sentences. A table says, for each of its seven points, what a script or hook enforces and what the agent is only told to do, with the files, rules and limits listed beneath; both diagrams are in plain words; "What it costs you" replaces "What you accept" (decision 0007).
- agents/search.md's description no longer says what the agent starts with, which differs by role; the plugin's always-on estimate is re-measured with it. The roadmap's second-tool item reads "a recorded handover test in a second tool".
- docs/architecture/overview.md points to the glossary for the guides, guards and sensors, to HARNESS.md §10 for the dispatch guard's accepted forms, and to SECURITY.md for what the hygiene rules report.
- HARNESS.md and scripts/README-lint.md say what each check does as its code does it: rule K4 fails a generated document without its header and warns when one is stale; rules S3 and S4 skip records, whose headers rule H3 checks; the staleness limits of knowledge files, the overview and runbooks, and the frozen-file rule, are instructed and have no check.
- HARNESS.md: the epic note, strategy/ and .mandate/ in the file map; the machine-made design habits as rules, with a departure from the design rules needing a decision ruled by the owner; a release waits for the owner at every profile, as the deliver and new-project skills now say; the generated table of roles is the role list.
- The DESIGN.md template lists the machine-made design habits as don'ts; all three copies of the brief template carry the same open-questions columns; HARNESS.md says gen-schema reads Drizzle schema files and Supabase migrations only, and that gen-code-map's --check compares only the part above its activity section.
- The brief template, HARNESS.md §7 and the planner give each open question its options and what it blocks; the review checklist gains two lesson themes and a search of the lessons register; the quick start, CONTRIBUTING.md and the roadmap explain ideas from the earlier rules that no page explained; decision 0007 is accepted.
- README.md says you approve each release at every profile, in the list of profiles, the workflow diagram and its description in words; the qa role, which checks the running product, stays at the full profile. The new-project skill describes the full profile in the words of HARNESS.md §3.
