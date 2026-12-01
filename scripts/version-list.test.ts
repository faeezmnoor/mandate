// The version everywhere a reader or a tool reads Mandate's current version: each line below holds VERSION's number.
// CI's version step checks the plugin files, dist/VERSION, the CHANGELOG heading and docs/README.md; this test adds
// AGENTS.md, README.md, the quick start, the rules page, the roadmap and STATE.md, so one commit moves them all and CI
// keeps them moved (slice 041, plan.md §4).
// No version number is written here: every expectation is built from VERSION.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const v = read("VERSION").trim();
const lines = (f: string) => read(f).split("\n");

test("VERSION holds one x.y.z", () => expect(v).toMatch(/^\d+\.\d+\.\d+$/));

test("the plugin files, dist/ and the CHANGELOG heading hold VERSION", () => {
  expect(read("dist/VERSION").trim()).toBe(v);
  expect(JSON.parse(read(".claude-plugin/plugin.json")).version).toBe(v);
  expect(JSON.parse(read(".claude-plugin/marketplace.json")).plugins[0].version).toBe(v);
  expect(lines("CHANGELOG.md").find((l) => l.startsWith("## "))).toMatch(new RegExp(`^## ${v.replace(/\./g, "\\.")} - \\d{4}-\\d\\d-\\d\\d$`));
  expect(lines("dist/RULES.md")[0]).toBe(`<!-- mandate-rules-version: ${v} -->`);
});

test("AGENTS.md, docs/README.md and README.md state VERSION", () => {
  expect(lines("AGENTS.md")[1]).toStartWith(`<!-- mandate: ${v} · `);
  expect(read("AGENTS.md")).toContain(`This is version ${v} (VERSION;`);
  expect(lines("docs/README.md").find((l) => l.startsWith("Harness: mandate "))).toStartWith(`Harness: mandate ${v} · `);
  expect(lines("README.md").map((l) => l.trim())).toContain(`Version: ${v}`);
  expect(lines("README.md").find((l) => /^Version \d/.test(l))).toStartWith(`Version ${v} (`);
});

test("the quick start's samples name VERSION", () => {
  const q = lines("docs/quick-start.md");
  expect(q.filter((l) => /^mandate \d+\.\d+\.\d+$/.test(l))).toEqual([`mandate ${v}`]);
  expect(q.filter((l) => l.includes('"Scaffold from Mandate '))).toEqual([`git commit -m "Scaffold from Mandate ${v}"`]);
});

test("the roadmap's direction and STATE.md's Now line name VERSION", () => {
  expect(lines("docs/roadmap.md").find((l) => l.startsWith("Direction: "))).toContain(`a first public release, ${v},`);
  expect(lines("docs/roadmap.md").find((l) => l.includes("that use Mandate have moved to "))).toContain(`have moved to ${v}.`);
  expect(lines("STATE.md").filter((l) => /^- \d+\.\d+\.\d+: /.test(l))).toEqual([expect.stringMatching(new RegExp(`^- ${v.replace(/\./g, "\\.")}: `))]);
});
