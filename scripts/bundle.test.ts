// The bundle must behave like the source: the whole fixture suite runs against the built mandate-check.mjs, and the
// gate-check cases against the built gate-check.mjs, with the same expectations. The build writes exactly four files.
import { test, expect } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildBundle, declaredOwnerNames } from "./build-lint-bundle";
import { fixtureSuite } from "./lib/fixture-suite";
import { gateCheckSuite } from "./lib/gate-check-suite";
import { fixture, text } from "./lib/gate-check-testkit";

const out = mkdtempSync(join(tmpdir(), "bundle-"));
const bundle = join(out, "mandate-check.mjs");
test("the bundle builds as one file with no externals", async () => {
  await buildBundle(out);
  const text = await Bun.file(bundle).text();
  expect(text.split("\n").slice(0, 5).join("\n")).toMatch(/^\/\/ mandate-check-version: \d+\.\d+\.\d+$/m);
  for (const n of declaredOwnerNames()) expect(text.toLowerCase()).not.toContain(n.toLowerCase());
});
test("--version prints the embedded version", () => {
  const p = Bun.spawnSync(["bun", bundle, "--version"]);
  expect(p.exitCode).toBe(0);
  expect(p.stdout.toString().trim()).toBe(readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim());
});
const version = readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim();
test("the build writes exactly four files, all at VERSION", async () => {
  await buildBundle(out);
  expect(readdirSync(out).sort()).toEqual(["RULES.md", "VERSION", "gate-check.mjs", "mandate-check.mjs"]);
  expect(readFileSync(join(out, "VERSION"), "utf8").trim()).toBe(version);
  expect(readFileSync(join(out, "gate-check.mjs"), "utf8").split("\n").slice(0, 3)).toContain(`// gate-check-version: ${version}`);
  const page = readFileSync(join(out, "RULES.md"), "utf8");
  expect(page.split("\n")[0]).toBe(`<!-- mandate-rules-version: ${version} -->`);
  expect(page).not.toContain("{{version}}");
  expect(page.replaceAll(version, "{{version}}")).toBe(readFileSync(join(import.meta.dir, "RULES.md"), "utf8"));
});
// gate-check needs Bun. Under another runtime it must stop with exit 5 and say so, never exit 0 having stamped nothing
// (a Node without import.meta.main would skip main() and exit 0). Runs only where node is on PATH.
const node = Bun.which("node");
if (!node) console.log("skipped: gate-check under node needs Bun (no node on PATH)");
test.skipIf(!node)("gate-check under node: needs Bun, exit 5, nothing stamped", async () => {
  await buildBundle(out);
  const { d, ledger } = fixture(["| G1 | `true` | exit 0 | |"]); // a committed ledger whose one gate Bun would stamp
  const before = text(ledger);
  const p = Bun.spawnSync([node!, join(out, "gate-check.mjs"), ledger], { cwd: d });
  expect(p.stderr.toString()).toContain("needs Bun");
  expect(p.exitCode).toBe(5);
  expect(text(ledger)).toBe(before);
});
await buildBundle(out); // fixtures are registered at load, so the files must exist before they run
fixtureSuite(bundle);
gateCheckSuite(join(out, "gate-check.mjs"), "bundle: ");
