# .claude/rules

Behaviour rules for Claude Code, one topic per file. A file without a `paths:` frontmatter field loads at launch with the same priority as CLAUDE.md and counts toward the 600-line read-first budget: keep all unscoped rules under 50 lines together. A file with `paths:` (glob list) loads only when Claude reads a matching file.

Example of a scoped rule file:

```
---
paths:
  - "src/**/*.tsx"
---
# UI rules
- Use tokens from DESIGN.md; no literal colours or spacing.
```
