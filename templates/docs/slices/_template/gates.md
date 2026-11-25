<!-- layer: records · status: living (while open) -->
# <id> · <slug> — gate ledger
Written before code. Only a script marks EVIDENCE by re-running CHECK. Prefer "zero failed" to "exactly N passed". The last two gates are always: full verification exits 0 at the final commit; each review file holds its verdict line.

| Gate | CHECK | EXPECT | EVIDENCE |
| --- | --- | --- | --- |
| G1 | `<cmd>` | exit 0, 0 failed | |

Columns: CHECK is one shell command; EXPECT is the decisive result; EVIDENCE is written only by gate-check (`<commit> <time> exit=<code>`). The gate-check script and the Stop hook find the columns by these exact header names.
A slice with an irreversible action adds a gate before SHIP whose CHECK is `grep -qF -- '- CHALLENGER: PROCEED · <the action and its exact command> · <commit>' docs/slices/<id>-<slug>/notes.md`, with the action and the commit filled in, and whose EXPECT is `exit 0`.
