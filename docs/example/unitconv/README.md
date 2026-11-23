# unitconv

unitconv converts a length between metres, kilometres, miles and feet from the command line. It exists as the worked example for Mandate: a repository small enough to read in full, carrying the files of the standard profile.

## Use it
`bun src/cli.ts 5 km mi` prints `3.10686` (five kilometres in miles, to five decimal places).

## How it works
One function, `convert` in src/convert.ts, scales the value to metres and back. See docs/architecture/overview.md.

## Status and licence
Example only, not maintained as a tool. Licence: see LICENSE.
