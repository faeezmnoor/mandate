<!-- layer: records · status: record · verified: 2026-11-23 -->
# Changelog

Notable changes to Mandate, in the form of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the reasons are in the decision records named. HARNESS.md §6 asks a repository for "one entry per merged slice, generated from the pull request"; Mandate's own work is planned and recorded outside this repository (decision 0005), so this file is written by hand for each release. The version heading names VERSION, as CI requires, and says Unreleased until the release is tagged.

## 0.1.0 - Unreleased

### Added
- The rules: FOUNDATIONS.md, version 0.6.1 (purpose, glossary, goals and ranked tenets), and HARNESS.md, the operating rules, in which each rule cites the requirement it implements (decisions 0002 and 0006).
- The Claude Code plugin: nine shared roles, fourteen skills and three hooks (block-dangerous-git, the dispatch guard and the Stop hook).
- mandate-check, a lint of 52 rules, each with a fixture it must fail or warn on, bundled as one file that each adopting repository copies (decision 0001).
- gate-check, the generators, the scaffold and the templates an adopting repository starts from.
- scripts/retired-names.test.ts, which fails when a tracked file uses a name that decision 0007 retired.
- scripts/placeholders.test.ts, which fails when a tracked Markdown file holds a placeholder such as `<id>` outside a code span, where a Markdown renderer would read it as an HTML tag and drop it.
- The public documents: README.md, docs/quick-start.md, the worked example in docs/example/unitconv, docs/architecture/overview.md, CREDITS.md, CONTRIBUTING.md and SECURITY.md; the MIT licence (decision 0003).

### Changed
- Mandate is described as a harness for Claude Code, and its names follow the field's vocabulary: HARNESS.md, mandate-check, `.mandate/`, the profile, the State rules ST1 to ST7 and the roster (decision 0007, proposed).
- A repository that adopted an earlier build renames what decision 0007 lists under its consequences.
