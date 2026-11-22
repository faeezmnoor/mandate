<!-- layer: records · status: living (while open) -->
# 001 · add-length-units — gate ledger
Written before code. Only a script marks EVIDENCE by re-running CHECK. Run from the repository root with the plugin's gate-check (docs/workflow.md).

| Gate | CHECK | EXPECT | EVIDENCE |
| --- | --- | --- | --- |
| G1 | `bun src/cli.ts 5 km mi` | exit 0, output contains "3.10686" | 9b4652a 2026-11-22T19:09:11.023Z exit=0 |
| G2 | `bun test` | exit 0, 0 failed | 9b4652a 2026-11-22T19:09:11.063Z exit=0 |
| G3 | `bun src/cli.ts 5 km parsec` | exit 1, output contains "unknown unit: parsec (use m, km, mi or ft)" | 9b4652a 2026-11-22T19:09:11.075Z exit=1 |
| G4 | `bash -c 'd=$(mktemp -d) && git archive HEAD > "$d/h.tar" && tar -xf "$d/h.tar" -C "$d" && sed -i.orig "s/1609.344/1609.34/" "$d/src/convert.ts" && ! (cd "$d" && bun test > /dev/null 2>&1) && echo "seeded wrong factor caught"'` | exit 0, output contains "seeded wrong factor caught" | 9b4652a 2026-11-22T19:09:11.200Z exit=0 |
| G5 | `bash -c 'bun test && bun .standard/standard-check.mjs .'` | exit 0, 0 failed | 9b4652a 2026-11-22T19:09:11.315Z exit=0 |
| G6 | `grep -x "VERDICT: APPROVE" docs/records/reviews/001-add-length-units-correctness-r2.md` | exit 0, output contains "VERDICT: APPROVE" | 9b4652a 2026-11-22T19:09:11.319Z exit=0 |

G6 reads the round-2 record: round 1 (docs/records/reviews/001-add-length-units-correctness.md) blocked on a P2 that the first fix round closed.
