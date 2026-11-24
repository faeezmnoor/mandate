<!-- layer: knowledge · status: living (changes only by decision) · verified: 2026-11-24 -->
# Foundations

This document states why Mandate exists, defines its terms, and sets the goals and the ten ranked tenets that every rule of [HARNESS.md](HARNESS.md) implements; [README.md](README.md) says what Mandate is and how to install it.

Version 0.7.0 · changed only by the maintainer (section 9)

This document carries its own version, separate from the version of Mandate as a whole (0.1.0, in VERSION); a change to it is released in a new version of Mandate (section 9).

The key words MUST, MUST NOT, SHOULD and MAY are used as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in capitals. Every numbered requirement in section 6 is mandatory unless it says SHOULD or MAY; a departure from a SHOULD needs a recorded reason, and MAY marks what is permitted.

## 1. Purpose and scope

These rules describe how one person directs coding agents across several repositories. They exist so that the owner can delegate planning, building, review and record-keeping to agents while keeping control of what is built, how good it is and what it costs. Every repository has the same structure, which holds what is done and next, the product documents and who decided what, so that work is handed over, checked and decided on in the same way in each one.

The rules rest on four assumptions. Where one does not hold, parts of Mandate will not fit.

- **One owner.** A single person is accountable for each product and makes the decisions reserved in T1. Teams with several owners are out of scope.
- **The owner judges outcomes, not diffs.** The owner approves goals, designs, decisions and releases, and does not review code line by line. This is why independent verification (T5) carries so much weight.
- **Several repositories of different sizes,** from a static site to a production application.
- **Claude Code for the plugin.** Mandate works best with Claude Code: the plugin's roles, skills and hooks run there and build on Claude Code's own features, and its checks are scripts that also run in CI. The structure is plain text in open formats that many coding tools read, and lines only Claude Code understands stay in CLAUDE.md and .claude/, so that any agent or AI model can pick a repository up (G1).

## 2. Terms

| Term | Meaning |
| --- | --- |
| Harness | Everything around a model that steers it or checks its work. Claude Code is itself an agent harness, the one built around the model; Mandate is an outer harness, Birgitta Böckeler's term for the harness a coding agent's users build around it for their own use case (CREDITS.md). Mandate's parts are the instructions, subagents, skills, hooks and checks, and the written rules they enforce. Mandate is not an agent runtime. |
| Harness engineering | The practice of building a harness and changing it whenever an agent fails, so that the failure cannot recur (T9). |
| Guide | A control that steers the agent before it acts. The rule documents (this file and HARNESS.md), AGENTS.md, a brief, a role file, a skill file and the templates the scaffold writes are inferential guides; the scaffold, which writes those templates, is a computational guide. "Guide" and "sensor" are the terms of the source credited in CREDITS.md. |
| Guard | Mandate's word for a control that refuses a single action at the moment the agent attempts it: a tool call, such as a Bash command or a subagent dispatch, or finishing its response. The guards are block-dangerous-git, a Claude Code hook that runs before each Bash command in a session; the dispatch guard, a Claude Code hook that runs before each subagent dispatch; the Stop hook, a Claude Code hook that runs each time the agent finishes responding; and the permission denies in a project's .claude/settings.json. Every guard is computational. SECURITY.md states what each hook refuses. |
| Sensor | A control that inspects what the agent has produced before the work moves on (to review, merge, release or close) and reports a verdict: mandate-check, a slice's gate, a review or the pre-flight check, which inspects the state the work has reached before an irreversible step. mandate-check and a slice's gates are computational sensors; reviews and the pre-flight check are inferential sensors. |
| Computational | Said of a control that is deterministic, decided by code: a script, a hook, the lint, or Claude Code's own permission check. Every guard, the scaffold, mandate-check and a slice's gates are computational. "Computational" and "inferential" are the terms of the source credited in CREDITS.md. |
| Inferential | Said of a control that depends on a model's judgement: a model reading a guide, or a reviewer judging the work. |
| Enforced rule, Instructed rule | Two kinds of rule. An enforced rule is made true by a script, a hook or a permission, so that breaking it fails a check or is refused; a computational control enforces it. An instructed rule is one the agent is told to follow, and only a review catches a breach of it; it is carried by an inferential guide. |
| Owner | The person accountable for a product. Decides direction and money, and approves work at the owner gates. An adopter of Mandate is the owner of their own repositories. |
| Adopter | A person who installs Mandate and brings their repositories onto it. |
| Maintainer | The person who maintains Mandate. |
| Project | The plain word for a repository and the product built in it. |
| Direction | Scope, priorities, target users, pricing, and anything published in the owner's name. |
| Decision rights | Who decides what. The owner decides direction and money and approves work at the owner gates; the orchestrator decides everything else, records the reason and how to reverse it, and reports afterwards (T1.2, T1.3, G8). |
| Request | What the owner asks for, before the orchestrator restates it in a brief. T2 and section 7 call it an instruction. |
| Orchestrator | The Claude Code session that plans and dispatches; Claude Code's documentation calls it the main conversation. Decides everything not reserved to the owner, and merges once the gates have passed. |
| Subagent | A role run in its own context: an agent started fresh for one job (plan, build, review, pre-flight check, bookkeeping), named by its role (planner, builder, reviewer, challenger, qa, designer, debugger, bookkeeper, search) and returning a report in a fixed format. |
| Roster | The roles the orchestrator dispatches for a type of work (fix, feature, epic, design, incident, content, harness), listed in skills/deliver/references/roster.md. |
| Plugin | The shared part of the harness: agents/, skills/, hooks/ and scripts/ of Mandate's repository, installed as a Claude Code plugin. |
| Slice | One change small enough to plan, build, review and merge in a single pull request, with one brief and one branch, kept in `docs/slices/<id>-<slug>/` while it is open (`<id>` is the tracker's id or a three-digit number, `<slug>` a short hyphenated name). A task here is a step inside a slice (tasks.md); comparable tools call the unit a change or a feature. |
| Slice branch | A branch named `slice/<id>-<slug>`, after the slice's folder `docs/slices/<id>-<slug>/`, on which the slice is built. The Stop hook checks only slice branches, close branches and a detached HEAD (SECURITY.md). |
| Close branch | A branch named `close/<id>-<slug>`, on which a slice's records are closed after its merge. |
| Wave | One builder building a slice's layers in order (data model, store or API, screen, component), with a failing test first at each layer (skills/build-wave). |
| Routine change | A slice that a revert undoes, adds no dependency, and changes nothing a user sees. |
| Brief | The file brief.md that scopes a slice for a subagent. It holds the restated goal and names the exact files and line ranges needed; every dispatch carries it. |
| Structured interview | Questions put one at a time, each with a recommended answer, until the goal, assumptions, scope and definition of done are written down. |
| Decision brief | One decision put to the owner: context, options, the trade-offs of each, a recommendation, and what happens if no answer comes. |
| Significant decision | A decision a council deliberates before it is made (T2.3): a plan spanning several slices, a technology or vendor choice, a decision that is hard to reverse, or anything the owner will be asked to rule on. In plain words, it is a bigger choice. |
| Owner item | Anything only the owner can do or decide. All open owner items for a repository are listed in one file. |
| Gate | A check that must pass before work moves on. A slice's gates each have a command and an expected result and live in its gate ledger; the gate before each stage of section 4, and an owner gate, is passed by a recorded verdict or ruling. A verdict comes from a script or from an agent that did not produce the work, and is stored as a record a script can read. |
| Gate ledger | The table of a slice's gates, gates.md: for each gate its CHECK command, its EXPECT result and its EVIDENCE column. It is written before any code. |
| Stamp | What the gate-check script writes for a gate whose command gave the expected result: the commit, the time and the exit code. Only the gate-check script is permitted to write a stamp. A gate is met when its EVIDENCE entry has the stamp's form and names HEAD or a commit in HEAD's history, whoever wrote it; otherwise it is unmet. gate-check's `--target <repo>` option runs the gates in another repository; for a stamp it writes that way, HEAD is that repository's, the one the ledger's `Target:` line names. |
| EVIDENCE column | The column of the gate ledger that holds one stamp per gate; a gate's entry is empty until gate-check stamps it. |
| Owner gate | A point where work stops for the owner's approval: the plan of a large piece of work, a design, a release. |
| Pre-flight check | A go or no-go check before an irreversible action, run by the challenger role in a separate subagent. |
| Irreversible action | A production deploy, a data migration, a run billed to a paid account, or publishing anything outside the repository. Each repository lists its own. |
| Seeded defect | A fault planted on purpose, in a scratch copy, to prove that a gate or a test fails on it: mutation testing done by hand. |
| Review lane | One concern of a review: correctness; security and privacy; performance and accessibility; design; or words. A reviewer covers one review lane per dispatch. |
| Fix round | One pass in which a builder corrects the findings of a review. |
| Council | A structured deliberation in which several subagents reason independently by different methods, one argues against the emerging view, and a chair writes the recommendation. |
| AGENTS.md, STATE.md | The entry file and the state file, the first and third files of the read-first chain. AGENTS.md says what the repository is and how to work in it. STATE.md says what is done, next and blocked. |
| Read-first chain | The files a session reads first, in this order: AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, the current slice's brief and any unscoped `.claude/rules/*.md` (a rule file with no `paths:` filter, which loads at launch); together they hold at most 600 lines (HARNESS.md §2). All of them are plain text in open formats that many coding tools read (section 1); CLAUDE.md and the rule files hold the lines only Claude Code understands. |
| Structure | The same files in the same places in every repository: one entry file that tells an agent how to work there (AGENTS.md), one state file that says what is done, next and blocked (STATE.md), and a fixed place for everything else, given by the file map (HARNESS.md §2) and scaled by the profile. The structure rules of mandate-check, S1 to S9, check it. |
| Layer | One of three kinds of document, each with its own rules for when it changes and who reads it: STATE (what is done, next and blocked, and the owner items; STATE.md is read in every session), KNOWLEDGE (the rules, the product documents and the decision records; outside the read-first chain, read only in the section a brief cites) and RECORDS (closed work and evidence; not read by default). A document's header names its layer (HARNESS.md §1). |
| Single source of truth | The one file where a fact is written. Other files cite it by path and do not copy it. |
| Cold start | Starting a session with no memory of the last one. The cold-start test, which checks that the read-first chain is enough to resume, is set out in goal G1 (section 5). |
| Handover | Passing work from one session, agent or AI model to the next. In Mandate it is not a separate step: STATE.md is rewritten each time a slice closes, so the next session, agent or AI model can start from the files (T6.1, G1). |
| Fleet | The repositories one owner runs on Mandate. |
| Decision record | A numbered record of one decision: context, options, outcome, consequences. A proposed record may be edited until it is accepted or rejected; an accepted record is never edited, and a later record supersedes it. A decision brief is a proposed decision record that asks the owner for a ruling (HARNESS.md §6). These are architecture decision records (ADRs) in MADR format. |
| Lesson | A recorded failure with its cost, the rule it produced, and the artefact that now holds the rule. |
| Archive | Closed work, reviews and evidence (docs/records/) and superseded files (docs/_archive/): the RECORDS layer. Kept, indexed, and not loaded by default. |
| mandate-check | The lint: the command that checks a repository's required files, budgets and headers against the rules. Its rules have ids such as S1, H9 or ST7. It runs in CI (HARNESS.md §11). |
| Profile | Minimal, Standard or Full: which files and stages a repository carries (HARNESS.md §3). |
| Model tier | Tier A (strongest), B (mid) or C (small): which class of language model a role runs on (HARNESS.md §10). "Tier" means only this; "tier A work" is work that needs a tier A model. |

## 3. The problems this addresses

Running coding agents across several repositories produces seven recurring failure modes. Mandate treats each as a harness problem, because each has a harness cause: what the agent is given to read, what it is allowed to do, or what it has to prove before its output is accepted.

| # | Failure mode | How it shows up | Answered by |
| --- | --- | --- | --- |
| 1 | Loss of direction | Agents build ahead of agreed intent. Decisions reach the owner as one-line prompts that cannot be answered without a follow-up question. | T1 |
| 2 | Unexamined inputs | Work starts from a one-sentence instruction and returns a competent answer to the wrong question. A significant choice is made by one agent in one pass. | T2 |
| 3 | Quality shortcuts | An interface is coded without a design phase. Text reaches users without being read as a user would read it. Money is spent on a method nobody tried on a sample. | T3 |
| 4 | Unguarded irreversible actions | A deploy, a migration or a paid run happens on one agent's judgement. A secret is committed to a public file. | T4 |
| 5 | Unverified claims | A status is reported from assumption. The agent that produced the work also reviews it. A gate cannot fail, so its green result carries no information. | T5 |
| 6 | State loss and context bloat | Each session starts from nothing, the same fact lives in several files, and rulings are asked for again. Agents are told to read whole plans and spend most of their tokens on context they do not need. | T6, T7 |
| 7 | Configuration drift | Each repository puts its files in its own places and keeps its own copies of the same roles, so no instruction or check can be shared. | T8 |

T9 and T10 are preventive. They exist so that the first eight keep holding as models change and as other people adopt Mandate.

## 4. How the work flows

Most tenets attach to a stage of this flow. A repository's profile decides how many roles and stages it uses; the order is fixed.

| Stage | Who acts | What it produces | Gate before the next stage |
| --- | --- | --- | --- |
| Intake | Orchestrator, with the owner | The restated goal and definition of done | Owner confirms, except for a routine change (T1.1, T2.1) |
| Plan | Planner subagent | Spec, plan, brief | For large or hard-to-reverse work: council, then owner gate (T2.3) |
| Build | Builder subagent, one per branch | Code and tests | The repository's full verification command passes |
| Review | Reviewer subagents, one review lane each | Findings and a verdict | Independent verdict; the reviewer's seeded defects are caught (T5) |
| Verify | QA subagent | Behaviour checked against the definition of done | Rendered or runtime evidence |
| Ship | Orchestrator | The merge; the release | CI green on the exact commit; pre-flight check before anything irreversible (T4); owner gate for a release |
| Close | Bookkeeper subagent | STATE.md, the archive, lessons | STATE.md verified against the merged commit (T6) |

## 5. Goals and non-goals

**Goals.** These eight are the acceptance tests of Mandate.

| # | Goal | Test | Tenet |
| --- | --- | --- | --- |
| G1 | Any agent or AI model can pick a repository up from its files | The cold-start test starts a fresh agent with no memory of earlier work and no earlier conversation, hands it the repository's read-first chain and no other file from the repository, and is run on two model tiers and recorded; the record of each run names the instruction files the agent says it held before reading anything (in Claude Code, for example, the user's own instruction file); on each tier the agent states correctly what is done, next and blocked; AGENTS.md passes the lint's rule E3 (no slash command, and none of the words hook, subagent, Opus, Sonnet or Haiku); no document names another coding tool or AI model as able to do this until the same test has passed there and been recorded | T6 |
| G2 | Status and owner items each have a single source of truth | No status section or owner-item section exists in two files | T6 |
| G3 | The owner sees open items on one page per repository | All open owner items for a repository are in one file, and no other file lists any | T1 |
| G4 | Shared roles and skills come from one source | No role or shared skill is defined in two repositories | T8 |
| G5 | Drift is caught by a script | In every repository the lint, mandate-check, runs in CI and fails on a seeded defect | T5, T8 |
| G6 | Adoption loses no rule and breaks no agent | Every rule has a home before its old file is retired, and no role or skill file points at a missing path | T6 |
| G7 | Mandate stays within its token and owner-time budgets | Tokens per slice stay under the T7 threshold and owner time under the T1 threshold | T1, T7 |
| G8 | Decisions follow the decision rights | In each closed slice every decision recorded in it names who made it; each owner ruling came as one decision brief; each orchestrator decision records its reason and how to reverse it | T1 |

**Non-goals.**

- **What to build.** Mandate does not say what to build or for whom; it says which product documents a repository keeps and where, not what they say.
- **Uniform depth.** A small repository carries fewer files and stages than a large one.
- Teams with several owners and agents running without an owner are out of scope (section 1).
- **Replacing Claude Code.** Mandate builds on Claude Code's subagents, skills, hooks and permissions, and does not reimplement them.

## 6. Tenets, in priority order

There are ten tenets. Each block gives the statement, the reason, the requirements and the measures. Requirements carry stable identifiers so that any rule elsewhere can cite the one it implements.

### T1. Owner intent governs

**Statement.** The owner decides direction and money, and approves work at the owner gates. Agents decide everything else and do the work.

**Why.** An agent unsure of what the owner wants either builds its own interpretation or asks about everything. The first produces the wrong thing; the second makes the owner the bottleneck. T1 settles in advance which decisions are the owner's and in what form they arrive. It ranks first because every other tenet serves an intent the owner has set; work that meets every other tenet but answers the wrong intent is wasted.

- **T1.1** A slice MUST NOT start until the owner has confirmed the restated goal and definition of done (T2.1). A routine change is exempt.
- **T1.2** Only decisions about direction and money go to the owner. Each MUST arrive as one decision brief and, where T2.3 applies, with the council's recommendation and its strongest dissent.
- **T1.3** Every other decision is the orchestrator's. It MUST be recorded with its reason and how to reverse it, and reported afterwards. When it is unclear whether a question is about direction, the agent escalates.
- **T1.4** Agents MUST NOT hand the owner a task a tool can perform.
- **T1.5** An owner ruling is durable. It is kept as a decision record, and no agent or audit may rewrite it. It is retired only by a later owner ruling that supersedes it, recorded as a new decision record.

**Measured by.** Owner asks that drew a clarifying question, logged in the close record: zero. Owner time per repository, recorded in the measurements file: within the weekly budget the owner sets at adoption.

### T2. Instructions and significant decisions are examined before they are acted on

**Statement.** An instruction is analysed and sharpened before work starts, and a significant decision is deliberated before it is made, with rigour in proportion to the stakes.

**Why.** Agents answer the question they are given. A one-sentence instruction yields a competent answer to a question the owner did not quite mean, and the gap shows only at review. An agent's own choices have the same weakness: a single pass by one agent tends to anchor on its first idea. T2 ranks second because a defect in the instruction or the decision carries through every later stage, and review catches it last, after the cost is spent.

- **T2.1** Every instruction MUST be restated before work starts: the goal, the assumptions, what is out of scope, and the definition of done. For a routine change this is a few lines in the brief. For a new feature, a large piece of work or anything hard to reverse, it is a structured interview.
- **T2.2** Questions go to the sources first. The agent MUST answer what the code, the records and research can answer, and ask the owner only what only the owner knows, each question with a recommended answer.
- **T2.3** A council MUST be convened for a plan spanning several slices, a technology or vendor choice, a decision that is hard to reverse, and anything the owner will be asked to rule on. Other decisions are the orchestrator's alone.
- **T2.4** A council recommends. It MUST NOT settle a question of direction or money, and it MUST NOT infer facts about the owner or the market that no source states.
- **T2.5** Council members who read the same material count as one opinion.

**Measured by.** Slices whose brief lacks a restated goal and definition of done: zero. Rework caused by a misread instruction (a field in the close record): falling. Council recommendations the owner overturns, with the owner's reason in the decision record: reviewed at each audit.

### T3. Quality before speed and cost

**Statement.** A slice is finished when it meets the definition of done agreed under T1.1 and T2.1. Speed and cost are reduced only within that limit.

**Why.** Agents stop at the first result that passes the checks they can see. If those checks are weaker than the owner's acceptance, the agent meets the weaker bar. T3 ranks above T4 to T10 because those tenets govern how work is done safely, verifiably and cheaply, and none of them is a reason to accept work below the definition of done.

- **T3.1** Before build, the plan MUST record what was looked up (existing code, prior decisions, external sources) and what it changed in the approach.
- **T3.2** Before money is spent on a paid service or a large run, the method MUST be tried on a small sample and the result recorded.
- **T3.3** In a repository with a user interface, design is a gated phase: direction, tokens, a rendered mock-up, an owner gate, then build. It MUST be reviewed on rendered screens by an agent that did not produce it (HARNESS.md §9).
- **T3.4** User-facing language MUST be reviewed by an agent that did not write it, against the audience's vocabulary as recorded in the repository (HARNESS.md §9).
- **T3.5** A cheaper model, a shorter brief or a skipped stage MAY be adopted only if escaped defects do not rise.

**Measured by.** Escaped defects (found after merge) per slice: no rise against the baseline recorded at adoption. Fix rounds per slice: one or fewer on average. Artefacts rejected at an owner gate: falling.

### T4. No irreversible action on one agent's judgement

**Statement.** An irreversible action is blocked by default and needs an independent go-ahead each time.

**Why.** Review and revert make most agent mistakes cheap. Irreversible actions bypass both, and agents tend to reach them at the end of long runs, when their context is most compressed and they are closest to reporting the task complete. T4 ranks above verification in general because these are the mistakes that cannot be corrected afterwards.

- **T4.1** Each repository MUST list its irreversible actions. Permissions or a hook MUST block each one by default.
- **T4.2** Before any irreversible action a pre-flight check by the challenger, a separate subagent, MUST return "proceed", from checks it ran itself, and the verdict is recorded.
- **T4.3** A migration MUST have a tested rollback or a backup before it runs.
- **T4.4** Agents MUST NOT hold a credential that can spend money without the owner's recorded go-ahead for that run.
- **T4.5** Secrets, personal data and private paths MUST NOT enter a public artefact, because publication cannot be undone. The lint, mandate-check, enforces this on every commit.

**Measured by.** Irreversible actions, as logged by the hook or the deploy provider, without a recorded pre-flight verdict: zero. Secrets or personal data found in public files: zero.

### T5. Evidence over assertion

**Statement.** Nothing is reported, merged or released on a claim that was not checked by something other than its author.

**Why.** A language model produces a fluent account of work whether or not the work happened. The owner does not read diffs (section 1), so an unverified account would reach the owner as fact.

- **T5.1** A status MUST be stated from an observation made in the same session and quoted in the report. Otherwise it is reported as unknown. Silence from a monitor is unknown.
- **T5.2** A builder MAY run its own tests. It MUST NOT issue the verdict that accepts its work. Review runs in a separate context, on a model tier at least as high as the builder's.
- **T5.3** Every gate MUST be shown to fail: a seeded defect is introduced when the gate is created and again at each audit, and the gate MUST go red. A reviewer of code also seeds defects in a scratch copy and reports which the tests caught.
- **T5.4** Completion is certified by a script that confirms every required gate record exists and passed at the final commit.
- **T5.5** A merge requires CI to have passed on that exact commit. An empty or pending list of checks blocks the merge.
- **T5.6** A finding that something does not exist MUST name how it was searched for.

**Measured by.** Status claims without quoted evidence, found in review: zero. Verdicts issued by the author of the work: zero. Gates that survive a seeded defect: zero.

### T6. State lives in the repository

**Statement.** All the state an agent needs to resume is committed to the repository.

**Why.** Agents keep no memory between sessions, and compaction drops detail within one. Anything not committed to the repository is lost to the next session. A fact kept in two files goes out of date in one of them as soon as the other is edited.

- **T6.1** STATE.md MUST hold what is done, next and blocked, within a line budget. It is rewritten when each slice closes and names the commit it was verified against (HARNESS.md §6).
- **T6.2** Every fact MUST have a single source of truth. Other files cite it by path; they do not copy it.
- **T6.3** Owner rulings and lessons MUST be committed to the repository. Memory held outside it (tool memory, chat history) is not authoritative.
- **T6.4** When a repository adopts Mandate, every rule MUST have a new home before its old file is retired (HARNESS.md §12).

**Measured by.** The cold-start test (G1): pass in every repository, run at adoption and monthly. Status or owner-item sections found in more than one file by mandate-check: zero.

### T7. Context is a budget

**Statement.** An agent is given what its task needs and nothing else, and the model tier is matched to the risk.

**Why.** Tokens cost money, and surplus context degrades output. The largest saving comes from not sending context in the first place: a brief that cites files by line range, in place of an instruction to read the plan. Compression techniques come a distant second.

- **T7.1** Files loaded in every session MUST stay within line and length budgets that mandate-check enforces (HARNESS.md §2).
- **T7.2** A subagent reads its brief (at most 200 lines) and the files it cites by line range. Closed work moves to the archive.
- **T7.3** The model tier is chosen by risk: the strongest for security, privacy, money, migrations and public claims; mid for routine building; small for bookkeeping and search (HARNESS.md §10). A repository MAY raise a model tier for a role and MUST NOT lower one.
- **T7.4** Subagents isolate context: each returns a report of at most 300 words, not a transcript. Skills and long documents load on demand.
- **T7.5** A change made to save tokens MUST be measured before and after, and is kept only if T3.5 holds.

**Measured by.** Tokens per builder per slice, recorded at close: below the baseline measured over the first ten slices after adoption, and SHOULD fall to half of it.

### T8. One structure and one set of roles

**Statement.** Every repository uses the same file map, scaled by its profile, and the same shared role definitions.

**Why.** Instructions, hooks and checks refer to file paths and role names. When these differ per repository, each instruction must be rewritten per repository and a check written for one cannot run in another.

- **T8.1** File names and locations MUST follow the file map (HARNESS.md §2). The profile decides which files and stages exist (HARNESS.md §3).
- **T8.2** The roles (planner, builder, reviewer, challenger, QA, designer, debugger, bookkeeper, search) are defined once and installed everywhere. A repository MAY keep a local role only where its instructions depend on that repository's domain (HARNESS.md §10).
- **T8.3** Formats MUST be open ones: AGENTS.md, Agent Skills, MADR decision records, Mermaid diagrams, the Google DESIGN.md format.
- **T8.4** Mandate is versioned. Each repository MUST record the version it follows.
- **T8.5** A new repository MUST start from the scaffold, the command that creates the required files for its profile.

**Measured by.** The lint, mandate-check, in CI: green in every repository. Roles defined in more than one place: zero.

### T9. Failures change the harness

**Statement.** A failure is closed when a check, rule or template exists that would catch a recurrence, and that check has been shown to fail on the original case.

**Why.** Correcting the output alone leaves the next session free to repeat the mistake. Rules written to work around an older model's weaknesses also go on constraining a newer one, so the harness needs pruning as well as additions.

- **T9.1** Every recorded lesson MUST name the artefact it changed.
- **T9.2** The harness MUST be audited after each model upgrade and at least every six months: instructions, skills and memory. Findings that change a rule the owner made, or one of Mandate's own rules, go to the owner; the orchestrator decides the rest. An audit that applies no finding MAY set the next date twelve months on; after two such audits in a row, whether to keep auditing goes to the owner.
- **T9.3** A scheduled duty MUST be enforced by a check that turns red when it is overdue.
- **T9.4** A harness change SHOULD be tested by re-running a small set of recorded runs and comparing outcomes and token counts (not yet built).

**Measured by.** Recurrence of a failure already covered by a lesson: zero. Owner corrections per month: falling. Age of the last audit: within six months, or within twelve after an audit that applied no finding.

### T10. Legible to outsiders

**Statement.** Someone with no history in these repositories can understand Mandate, adopt it and adapt it.

**Why.** If only its author can run the harness, nobody else can check it or adopt it. Every new agent session also starts with no history, so instructions written for a newcomer serve agents too.

- **T10.1** The public repository MUST carry what an adopter needs, and no private detail from the originating projects (names, people, credentials, rulings).
- **T10.2** Every term is defined once, in section 2, and used with that meaning.

**Measured by.** A fresh agent given only the public README brings a new repository to a passing mandate-check: yes, tested at each release.

## 7. Precedence

1. All ten tenets apply at all times. Rank is consulted only when two of them cannot both be met.
2. The higher-ranked tenet prevails. The agent records which tenet gave way and why: in the slice's close record for a routine conflict, in a decision record when the owner rules.
3. T1 refers to what the owner has actually said. An agent MUST NOT infer that the owner would trade away T2 to T5 for speed. Only an explicit instruction from the owner, for the case in hand or as a standing ruling, sets a lower tenet aside.
4. A repository's profile decides which files and stages it carries (T8.1). Any other relaxation of a tenet needs the owner's ruling and a decision record.

| Conflict | Prevails | Reason |
| --- | --- | --- |
| Sharpening an instruction (T2) against the owner's time (T1) | T1 | If a structured interview would cost the owner more time than the work risks, the agent records its assumptions in the brief and proceeds; the owner corrects them at the plan gate. |
| A stronger review (T3) against the owner's time (T1) | T1 | A new check is added as a gate that an agent's verdict passes, not as an owner gate, unless it concerns direction or money. |
| Launching sooner against a spend or privacy limit (T4) | T4 | Speed is not one of the tenets, so it cannot outrank T4. |
| A cheaper model or a thinner brief (T7) against output quality (T3) | T3 | T3.5 applies: the change is reverted if escaped defects rise. |
| Independent review and seeded defects (T5) against token cost (T7) | T5 | The owner does not read diffs, so an unverified result reaches the owner as fact. |
| A brief quoting a rule (T7) against a single source of truth per fact (T6) | T6 | A brief cites by path and line range, and copies a rule only with its source. |
| One structure (T8) against a small repository's overhead (T7) | T8 | The profile sets the minimum; T7 decides that nothing beyond it is added. |
| An audit removing a rule (T9) against a rule the owner made (T1) | T1 | An audit proposes; the owner rules. |
| Rulings kept in the repository (T6) against a public repository (T10) | T4 (T4.5) | Private detail is redacted, or the record stays in a private repository. |

## 8. Traceability

Every section of HARNESS.md, and every rule, role, skill and check, cites the requirement it implements (for example T5.3). Rules that implement no requirement are removed at the next audit. A requirement with no mechanism is listed as a known gap on the roadmap, docs/roadmap.md.

## 9. Change control

Only the maintainer changes this document. A change is proposed as a decision record that names the tenets affected, and is released as a new version of Mandate with an entry in CHANGELOG.md. An adopter MAY fork it; a repository that departs from it records the departure in a decision record.
