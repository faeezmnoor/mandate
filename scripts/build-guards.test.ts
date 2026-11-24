// The build refuses a bundle containing a name docs/workflow.md declares under `owner-names:`, or a non-builtin import (HARNESS.md §10). Each refusal is exercised with a temporary source file.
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

// The owner-name refusal covers all three built files: the gate script and the rules page as well as the lint (review N8).
test("build refuses a gate script or a rules page holding a declared owner name", async () => {
  const dir = mkdtempSync(join(tmpdir(), "guard3-"));
  try {
    mkdirSync(join(dir, "docs")); writeFileSync(join(dir, "docs/workflow.md"), declaring);
    const names = declaredOwnerNames(dir), clean = join(dir, "clean.ts"), named = join(dir, "named.ts"), page = join(dir, "RULES.md");
    writeFileSync(clean, 'console.log("ok");\n'); writeFileSync(named, 'console.log("by Jane Example");\n');
    writeFileSync(page, "<!-- mandate-rules-version: {{version}} -->\nKept by jexample.\n");
    await expect(buildBundle(join(dir, "o1"), clean, names, named)).rejects.toThrow("gate-check.mjs contains an owner name");
    await expect(buildBundle(join(dir, "o2"), clean, names, clean, page)).rejects.toThrow("RULES.md contains an owner name");
    await expect(buildBundle(join(dir, "o3"), clean, names, clean)).resolves.toBeUndefined();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// S9 reads a banner on line 3 of the real built bundle, not only line 1 (the shebang and `// @bun` come first), and the
// real gate script and rules page of the same build pass beside it.
test("a vendored real build (lint banner on line 3, gate script, rules page) passes S9", async () => {
  const out = mkdtempSync(join(tmpdir(), "vend-"));
  try {
    await buildBundle(join(out, "b"));
    const bundle = readFileSync(join(out, "b/mandate-check.mjs"), "utf8");
    expect(bundle.split("\n")[2]).toMatch(/^\/\/ mandate-check-version: \d+\.\d+\.\d+$/);
    const proj = join(out, "p");
    cpSync(join(fixtures, "pass-bundle-current"), proj, { recursive: true });
    for (const f of ["mandate-check.mjs", "gate-check.mjs", "RULES.md"]) cpSync(join(out, "b", f), join(proj, ".mandate", f));
    const version = readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim();
    const a = join(proj, "AGENTS.md");
    writeFileSync(a, readFileSync(a, "utf8").replace("0.8.0", version));
    const r = makeRun(join(import.meta.dir, "mandate-check.ts"))(proj, { MANDATE_VERSION_FILE: join(import.meta.dir, "../VERSION") });
    expect(fails(r)).toEqual([]);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
