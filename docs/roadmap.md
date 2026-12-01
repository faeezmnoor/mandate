<!-- layer: state · status: living · verified: 2026-11-29 · budget: 30 lines -->
# Roadmap — mandate
Direction: a first public release, 0.2.0, that an outside developer can install, adopt and trust (FOUNDATIONS.md §1; decision 0004).
## Now
- nothing

## Next
- nothing; the items under Later are taken in the order listed

## Later
- The lint groups marked "not yet built" in scripts/README-lint.md: Planning (Mermaid parses, cited flow ids exist) and Design (DESIGN.md tokens)
- The other parts HARNESS.md marks "not yet built": docs-gc, gen-fleet and FLEET.md, the mandate-check and docs-gc skills, generators in project CI, a sync command for a plugin copy, and the check that the token copies of two repositories of one product are equal (HARNESS.md §9)
- A stable id for each rule paragraph of HARNESS.md, and the install rule (HARNESS.md §10 names a local marketplace, the README and quick start install from GitHub), each waiting on a decision record; whether a project's own stages may rename the seven stages or only add to them (R9); and a page for the owner of a project on what Mandate asks of them and what it costs them in time (after 0.2.0)
- A stale text in the scripts: scripts/traceability.test.ts's preamble check still admits a self-description line in HARNESS.md that the preamble no longer holds (remove the dead admission)
- Design documents (docs/design/) for projects whose product shows text to its users without declaring a user interface, and the rest of docs/design/ below the full profile; the standard profile with a user interface already gets docs/design/words.md. This changes rule S1, its fixtures and the scaffold, so it waits for the next minor version of the lint, after the repositories that use Mandate have moved to 0.2.0.
## Known gaps (requirements known to lack a full mechanism, and what each means for an adopter; kept by hand, so a gap not listed here is not proof that one is covered)
- T1.1 — the owner's confirmation of the restated goal is recorded on the brief's Goal line, but no check refuses a plan or a build without it: do not start before you have replied.
- T3.1 — the plan template asks what was looked up, but no check refuses a build whose plan leaves it empty: your reviewers must notice.
- T4.1 — docs/workflow.md lists the irreversible actions, but no check proves each is denied in .claude/settings.json: verify the deny rules yourself; the rules in the settings template were checked against Claude Code's documentation and have not been tried in a real session.
- T4.4 — nothing stops an agent from holding a credential that can spend money: keep such credentials out of the agent's environment.
- T5.3 — gates are seeded when created, but no audit step seeds every gate again: a gate that stopped failing stays green until someone seeds it.
- T7.2 — no script moves closed work and stale documents to the archive (docs-gc): the bookkeeper moves them by hand, or they accumulate.
- T9.3 — of the scheduled duties only STATE.md's age and the harness audit are checked: the staleness limits of knowledge files, the overview and runbooks (HARNESS.md §11), the monthly cold-start test, archive move and measurement read depend on your calendar.
- T9.4 — no regression set of recorded runs: a change to the harness cannot yet be compared against earlier runs.
- Table cells — scripts/placeholders.test.ts finds a placeholder a renderer drops, but nothing counts the cells of a table row: a `|` inside a code span in a table cell still splits the cell, so escape it as `\|` and check the rendered table.
- Scaffold, template defect — the scaffold exits 1 for a lint FAIL, a defect in Mandate's own templates, only when its target was empty before the run (a `.git` folder aside): in a folder that already holds a file, even only a LICENSE or a README.md, it prints the FAIL row and exits 0, so read the lint summary it prints, not only its exit code.
- Scaffold, named pipe — a named pipe at docs/README.md in the target makes the scaffold wait for ever in the decision-index generator: remove it before you run the scaffold.
## Not planned
- A recorded handover test in a second tool; an update pull-request bot; whole-app implementation plans; design tokens shared across repositories (deferred to a decision).
- Parts of the earlier rules Mandate was built from, left out for these reasons: an issue tracker that mirrors the repository, because the tracker is optional for an adopter; lessons written straight into Mandate, because an adopter cannot write here (CONTRIBUTING.md says how a lesson comes back); the cost figures (tokens and agent runs) the earlier rules gave for each kind of failure, because their raw data cannot be published; a test that every rule is written in exactly one file, by sampling ten rules, which was never run (T6.2 keeps the rule itself); a release ladder, which the earlier text named and never defined (the owner's release gate is kept, HARNESS.md §10); the records of past work, kept outside this repository (decision 0005); and the owner's own rules for interface text and the market's conventions, which each project keeps in its docs/design/ux-writing.md.
