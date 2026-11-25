// Two warnings pinned to the profiles they belong to: rule S1's words.md WARN at Standard only (Full fails on the whole
// of docs/design/ instead), and rule ST7's missing-line WARN only at a declared profile.
import { expect, test } from "bun:test";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assemble } from "./assemble";
import { fixtures, makeRun } from "./lib/fixture-suite";

const run = makeRun(join(import.meta.dir, "mandate-check.ts"));
const inTmp = (f: (dir: string) => void) => {
  const dir = mkdtempSync(join(tmpdir(), "profile-warns-"));
  try { f(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
};

test("S1: at Full with UI, a missing docs/design/words.md gives no Standard WARN", () => inTmp((dir) => {
  assemble(dir, { profile: "full", ui: "yes", db: "no" });
  expect(existsSync(join(dir, "docs/design/words.md"))).toBe(true);
  rmSync(join(dir, "docs/design/words.md"));
  const rows = run(dir, {}).rows;
  expect(rows.filter((r) => r.rule === "S1" && r.level === "WARN" && /words\.md/.test(r.msg))).toEqual([]);
}));

test("ST7: with no profile declared, a missing audit line gives no ST7 row", () => inTmp((dir) => {
  cpSync(join(fixtures, "S1-noprofile"), dir, { recursive: true });
  expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).not.toMatch(/audit:/);
  const r = run(dir);
  expect(r.rows.some((x) => x.rule === "S8"), r.out).toBe(true);
  expect(r.rows.filter((x) => x.rule === "ST7")).toEqual([]);
}));

test("ST7: with an unknown profile, a missing audit line gives no ST7 row", () => inTmp((dir) => {
  cpSync(join(fixtures, "S1-noprofile"), dir, { recursive: true });
  const f = join(dir, "AGENTS.md");
  writeFileSync(f, readFileSync(f, "utf8").replace("<!-- mandate: 0.8.0 · ", "<!-- mandate: 0.8.0 · profile: tiny · "));
  const r = run(dir);
  expect(r.rows.some((x) => x.rule === "S6"), r.out).toBe(true);
  expect(r.rows.filter((x) => x.rule === "ST7")).toEqual([]);
}));
