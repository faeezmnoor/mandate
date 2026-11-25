<!-- layer: knowledge · status: living · verified: 2026-11-23 -->
# The five answers

| Answer | Values | Effect |
| --- | --- | --- |
| profile | minimal, standard, full | the file set (HARNESS.md §2, §3) |
| name | free text | fills every `<project>` placeholder |
| UI | yes, no | Standard adds DESIGN.md and docs/design/words.md; Full adds docs/product/flows.md and the rest of docs/design/ (Minimal adds nothing, HARNESS.md §2) |
| DB | yes, no | Standard and Full add docs/architecture/schema.md (generated; a header-only placeholder until the first migration) |
| visibility | public, private | recorded on the docs/README.md declaration line; a public repository needs a LICENSE, and its owner-name check FAILs (the e-mail and phone checks FAIL in every repository; an e-mail address in a pinned record of a private repository is a WARN) |

## Recommending a profile
- Minimal: a single-purpose tool or a one-page site; one agent, PR with green CI.
- Standard: a product with a backend or more than one kind of work; orchestrator plus fresh subagents, slices, owner queue.
- Full: a mobile or web app with releases, design and data (store builds, screens judged at viewports); adds design and experience gates and runbooks. At every profile a release waits for the owner's approval (HARNESS.md §10).
- Start low only if the project is small for good reason: moving to a higher profile later needs a decision record.

## Public repositories
- Ask for the licence or "all rights reserved" before the first commit; write LICENSE only from the owner's choice.
- docs/workflow.md `owner-names:` lists the words the lint treats as the owner's name; fill it from the owner's answer, but never write those words in a committed prose file.
- No internal queue text in README.md; the README states what the project is, for whom, and how to run it.
