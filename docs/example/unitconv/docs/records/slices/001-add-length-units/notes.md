<!-- layer: knowledge · status: living (while open) · verified: 2026-11-23 -->
# 001 · add-length-units — notes

## Builder decisions
- `convert` returns the value unchanged when both units are the same, so `2 m m` prints `2` with no floating-point step (verified: `bun src/cli.ts 2 m m` prints 2).
- The factor lookup uses `Object.hasOwn`, so a name such as `toString` is an unknown unit, not an inherited property (verified: `bun src/cli.ts 1 toString m` exits 1 with the unknown-unit line; no test covers it).
- The first fix round tests src/cli.ts by running it as a child process, because the command line is where the approved error lines are printed (verified: seed S6 fails `bun test` after the fix).

## Review verdicts
- correctness: VERDICT: BLOCK (round 1, docs/records/reviews/001-add-length-units-correctness.md)
- correctness: VERDICT: APPROVE (round 2, docs/records/reviews/001-add-length-units-correctness-r2.md)

## Not checked
- Behaviour under Node.js; the repository runs under Bun only (decision 0001).
