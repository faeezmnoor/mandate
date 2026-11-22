<!-- layer: knowledge · status: living · verified: 2026-11-22 -->
# User instructions snippet

The owner pastes these three lines under "## Mandate" in the user-level `CLAUDE.md` of their Claude Code configuration folder once, replacing the two placeholders; this file is their source, and the improve skill reports any difference. They make a new session start the standard without being asked; the dispatch guard (a hook in this plugin that refuses an agent dispatch without a slice brief) is the second trigger.

```
- Every new repository under `<your projects folder>` follows Mandate: run the plugin skill `new-project` (mandate) before the first commit.
- A repository without `AGENTS.md` or `.standard/` is not adopted: run `new-project` (greenfield) or plan a migration slice (Mandate's STANDARD.md §13, at `<path to your Mandate checkout>`). Never scaffold over existing code.
- In any adopted repository read `AGENTS.md` first; dispatch agents only with a slice brief and a tier line (the dispatch guard refuses otherwise).
```
