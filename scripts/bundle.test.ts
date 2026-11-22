// The lint bundle must behave like the source: the whole fixture suite runs against dist/standard-check.mjs with the same expectations.
import { test, expect } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildBundle, declaredOwnerNames } from "./build-lint-bundle";
import { fixtureSuite } from "./lib/fixture-suite";

const out = mkdtempSync(join(tmpdir(), "bundle-"));
const bundle = join(out, "standard-check.mjs");
test("the bundle builds as one file with no externals", async () => {
  await buildBundle(out);
  const text = await Bun.file(bundle).text();
  expect(text.split("\n").slice(0, 5).join("\n")).toMatch(/^\/\/ standard-check-version: \d+\.\d+\.\d+$/m);
  for (const n of declaredOwnerNames()) expect(text.toLowerCase()).not.toContain(n.toLowerCase());
});
test("--version prints the embedded version", () => {
  const p = Bun.spawnSync(["bun", bundle, "--version"]);
  expect(p.exitCode).toBe(0);
  expect(p.stdout.toString().trim()).toBe(readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim());
});
await buildBundle(out); // fixtures are registered at load, so the file must exist before they run
fixtureSuite(bundle);
