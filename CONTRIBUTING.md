<!-- layer: knowledge · status: living · verified: 2026-11-22 -->
# Contributing

Mandate is a standard first and code second, so most changes are changes of rule, and a change of rule is decided before it is written. Policy: every pull request is reviewed against the rules on this page before it is merged. Not every proposal will be accepted, and the reasons a proposal is likely to be declined are listed below so that you can judge before you spend time on it.

## Before you start

A typo or a broken link can go straight to a pull request. For anything else, [open an issue](https://github.com/faeezmnoor/mandate/issues) that states the problem with evidence: the failure you saw, the repository tier, the rule or tenet involved, and what you expected. An issue that proposes a new rule names the requirement in FOUNDATIONS.md it would implement (for example T5.3). If it implements none, say which requirement is missing; that is a change to FOUNDATIONS.md and goes through the maintainer (FOUNDATIONS.md §9).

## How a change is proposed

**A change of rule.** Write a decision record in docs/decisions/ from `docs/decisions/_template.md` (MADR format) with `status: proposed`: the context and the evidence, the options with the trade-offs of each, the outcome you recommend, and its consequences, including what an adopter has to change. Name the tenets and requirements it affects. An accepted record is never edited; a later change supersedes it with a new record. The change itself then lands in STANDARD.md, with the requirement ids at the end of each rule it adds or alters, and in the agents, skills and templates that carry the rule.

**A new check.** Every rule of the standard check ships with a committed fixture under `scripts/fixtures/<rule-id>/` on which it must fail (a rule that only warns has fixtures on which it must warn), and a check without one is not merged (STANDARD.md §12). A rule with an exemption also gets a `pass-` fixture that shows the exemption holding and a lookalike that does not get through. Add the rule id to `RULES` in scripts/lib/common.ts, its detail and requirement to scripts/README-lint.md, and rebuild the bundle with `bun run scripts/build-lint-bundle.ts`; CI fails when the committed dist/ differs from a fresh build. Each script and test file stays at most 300 lines, with helpers in scripts/lib/; scripts/size.test.ts checks it.

**A change to a role or skill.** Keep the `Implements:` line naming the requirements the file carries; scripts/traceability.test.ts checks it. A skill's description stays under 600 characters with at most one "Not for" clause, and its body under 150 lines, with the rest in references/.

**Versions.** A release moves VERSION, dist/VERSION, .claude-plugin/plugin.json, .claude-plugin/marketplace.json, the first heading of CHANGELOG.md and the declaration line of docs/README.md together; CI fails when one differs. Below 1.0.0 a minor release may change a rule (decision 0004).

## Before you open a pull request

Run the full verification from the repository root; it must exit 0:

```sh
bun test scripts/ && bun run scripts/standard-check.ts .
```

The tests run every fixture (a failing fixture must fail on its own rule and, apart from four exceptions listed in scripts/lib/fixture-suite.ts, on no other; a warning-only rule's fixtures must warn), the hook tests and the traceability test. The standard check then lints this repository with visibility public, so an e-mail address, a home path or a name declared under owner-names in docs/workflow.md fails it; other personal names are not detected, so check for them yourself. A pull request is merged only when CI has passed on its exact head commit, by squash merge.

## What will not be accepted, and why

- **A rule that implements no requirement.** FOUNDATIONS.md §8 removes such rules at the next audit, so adding one creates work for the next audit.
- **A check that has never been seen to fail.** A gate that cannot fail certifies nothing (T5.3).
- **A dependency beyond Bun.** Each adopting repository copies the lint as one file with no imports, so a dependency would become every adopter's dependency (decision 0001).
- **Private detail.** The names of private people or projects, home paths, e-mail addresses, credentials, or anything from the repository you work in. Publication cannot be undone (T4.5).
- **An edit to an accepted decision record.** Supersede it with a new one.
- **A claim of effect without data.** Mandate states no measured benefit, and a contribution that adds one needs its method and its numbers in the repository.
- **Support for another agent runtime presented as tested.** The standard assumes Claude Code (FOUNDATIONS.md §1); notes on other runtimes are welcome when they say what was and was not tried.
- **Agent instructions in README.md.** They belong in AGENTS.md, skills or agent files (STANDARD.md §3).

## Licence

No sign-off or contributor agreement is asked for. A pull request is accepted as a contribution under the MIT licence in [LICENSE](LICENSE), with the copyright held by the Mandate contributors (decision 0003).
