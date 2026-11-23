# Output shape of a harness audit (all three audits)

The single source of truth for the shape of an audit's written output; audit-instructions, audit-skills and audit-memory all use it.

- File: `docs/slices/<id>-<slug>/audit-<part>.md` (part = instructions, skills or memory), at most 400 lines, opening with the docs header `<!-- layer: knowledge · status: living (while open) · verified: YYYY-MM-DD · budget: 400 lines -->`.
- No owner name, home path, e-mail address or phone number: write `~/` and "the owner".

## Sections, in order
1. **Scope read.** What was read (files, folders, commands), and what was not read and why.
2. **Summary table.** `| Id | Finding (one line) | Decision | Conf. | Risk | Prio | Goals |`, one row per finding, then a counts line: apply now N · needs the owner N · rejected N.
3. **Always-loaded cost.** What loads in every session or every start in this audit, with lines, words, characters and the longest line; the number a later audit compares against.
4. **Apply now.** Findings that are mechanical and verifiable and need no judgement of the owner's taste or direction; the five-part block each (references/finding-form.md).
5. **Needs the owner.** One block each, ending with one line: what the owner must decide, the options and a recommendation. Ordered most urgent first.
6. **Rejected.** Each with the goal or the protected item it would weaken.
7. **Not covered.** What this audit did not check, so a later one starts there.

## After approval
The slice's rulings file lists the approved ids under "apply", the owner's ids under "needs the owner" (one at a time, in order) and the rejected ids. The builder's notes.md keeps one ledger line per applied id: finding → what changed, `file:line` before → after, or "pointer to `<home>`"; no rule may end with zero homes.
