// AGENTS.md section 6: every script stays under 300 lines; helpers go in scripts/lib/. Fixtures are data, not scripts.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("every script and test under scripts/ is at most 300 lines", () => {
  const over: string[] = [];
  for (const f of new Bun.Glob("**/*.{ts,sh,mjs}").scanSync({ cwd: import.meta.dir })) {
    if (f.startsWith("fixtures/")) continue;
    const n = readFileSync(join(import.meta.dir, f), "utf8").replace(/\n$/, "").split("\n").length;
    if (n > 300) over.push(`scripts/${f}: ${n} lines`);
  }
  expect(over).toEqual([]);
});
