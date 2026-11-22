// The build refuses a bundle containing a name docs/workflow.md declares under `owner-names:`, or a non-builtin import (STANDARD.md §11). Each guard is exercised with a temporary source file.
import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildBundle, declaredOwnerNames } from "./build-lint-bundle";
import { makeRun, fails, fixtures } from "./lib/fixture-suite";

function buildFrom(src: string, workflow?: string) {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  const entry = join(dir, "entry.ts");
  writeFileSync(entry, src);
  if (workflow !== undefined) { mkdirSync(join(dir, "docs")); writeFileSync(join(dir, "docs/workflow.md"), workflow); }
  const names = workflow === undefined ? undefined : declaredOwnerNames(dir);
  return buildBundle(join(dir, "out"), entry, names).finally(() => rmSync(dir, { recursive: true, force: true }));
}

const declaring = "## Hygiene\n- owner-names: [Jane Example, jexample]\n";
test("build refuses a source whose output contains a name docs/workflow.md declares under owner-names", async () => {
  await expect(buildFrom('console.log("written by Jane Example");\n', declaring)).rejects.toThrow("owner name");
  await expect(buildFrom('console.log("by JEXAMPLE");\n', declaring)).rejects.toThrow("owner name");
});
test("build accepts the same source when no owner name is declared (the placeholder is not a name)", async () => {
  await expect(buildFrom('console.log("written by Jane Example");\n', "- owner-names: [<first name>, <handle>]\n")).resolves.toBeUndefined();
});
test("build refuses a non-builtin import in the output", async () => {
  await expect(buildFrom('import * as m from "node:not-a-real-module";\nconsole.log(m);\n')).rejects.toThrow("external imports");
});
test("build accepts a clean source with a node builtin", async () => {
  await expect(buildFrom('import { join } from "node:path";\nconsole.log(join("a", "b"));\n')).resolves.toBeUndefined();
});

// S9 reads a banner on line 3 of the real built bundle, not only line 1 (the shebang and `// @bun` come first).
test("a vendored real bundle (banner on line 3) passes S9 and the banner is on line 3", async () => {
  const out = mkdtempSync(join(tmpdir(), "vend-"));
  try {
    await buildBundle(join(out, "b"));
    const bundle = readFileSync(join(out, "b/standard-check.mjs"), "utf8");
    expect(bundle.split("\n")[2]).toMatch(/^\/\/ standard-check-version: \d+\.\d+\.\d+$/);
    const proj = join(out, "p");
    cpSync(join(fixtures, "pass-bundle-current"), proj, { recursive: true });
    cpSync(join(out, "b/standard-check.mjs"), join(proj, ".standard/standard-check.mjs"));
    const version = readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim();
    const a = join(proj, "AGENTS.md");
    writeFileSync(a, readFileSync(a, "utf8").replace("0.8.0", version));
    const r = makeRun(join(import.meta.dir, "standard-check.ts"))(proj, { STANDARD_VERSION_FILE: join(import.meta.dir, "../VERSION") });
    expect(fails(r)).toEqual([]);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
