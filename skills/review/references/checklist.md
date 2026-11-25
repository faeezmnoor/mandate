# Pre-review checklist (the classes that caused most fix rounds)
- A check that cannot fail: the assertion holds whether or not the code is right.
- A check that shares the code's own assumptions: it reads the same input, constant or list as the code it checks, so it agrees with the code when both are wrong. Give it a source of its own.
- A check that sees a different world locally and in CI: an untracked or ignored file, a dirty working tree, the local clock or a local tool version. Read tracked files only, as CI does, and pin what varies.
- A check stamped at an earlier commit than the one it certifies.
- A check that covers one path and misses a second path to the same result.
- Behaviour that depends on the real clock, core count or runtime version.
- A message that states something untrue on a rare path (failure, offline).
- A switch-off test that never exercises the switched-on branch.
- Two facts each safe to publish alone that identify someone or something when a reader combines them (a first name in one file and a home town in another).
- A layout test that asserts a style class name rather than the measured distance between rendered elements.
- A screenshot taken without a cleared-cache bundler restart.
- A test that asserts a platform tool's exit code or message (ls, rm, grep differ between macOS and Linux CI).
- A finding that something does not exist, with no record of how it was searched for (the command, the paths, the terms).
- Before you finish, search the project's docs/lessons.md for a lesson whose failure the change repeats, and name it in the finding.
- Scratch copies for seeded defects: `git worktree add --detach <path> HEAD` or `git clone`; never `cp -R` of a worktree (its `.git` file points at the real repository).
- Any allow-list or placeholder predicate: seed a lookalike that shares the prefix or substring (fakeish, testimony, notexample); a prefix match is a BLOCK.
- A read-first line shortened to meet a budget: read each old line against its new lead; the lead keeps every current fact and every restriction (off, not deployed, never, only after). A record that still holds the old words elsewhere does not meet this.

Projects append their own classes in their references file.
