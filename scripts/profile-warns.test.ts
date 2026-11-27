// Warnings pinned to the profiles and cases they belong to: rule S1's words.md WARN at Standard only (Full fails on the
// whole of docs/design/ instead), rule ST7's missing-line WARN only at a declared profile, and the S1, S4 and ST4 cases.
import { expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

// S1 reads the declared Visibility (docs/README.md's declaration line): a private repository is not told to add a LICENSE.
test("S1: LICENSE by declared visibility", () => inTmp((dir) => {
  assemble(dir, { profile: "standard", ui: "no", db: "no" });
  rmSync(join(dir, "LICENSE"));
  const f = join(dir, "docs/README.md"), base = readFileSync(f, "utf8");
  const licence = (vis: string) => {
    writeFileSync(f, base.replace("Visibility: <public|private>", vis));
    return run(dir, {}).rows.filter((r) => r.rule === "S1" && /LICENSE/.test(r.msg));
  };
  expect(licence("Visibility: private")).toEqual([]);
  expect(licence("Visibility: public")).toEqual([{ rule: "S1", level: "WARN",
    msg: "LICENSE missing: docs/README.md declares Visibility: public, and a public repository needs a licence or a deliberate all-rights-reserved notice" }]);
  expect(licence("")).toEqual([{ rule: "S1", level: "WARN", msg: "LICENSE missing (required if the repository is public; docs/README.md declares no Visibility)" }]);
}));

// S4 reads records: a file under docs/records/ whose layer is not records warns; docs/_archive/ is still not read.
test("S4 records: a moved slice file without the records header warns; the same file in docs/_archive/ does not", () => inTmp((dir) => {
  assemble(dir, { profile: "standard", ui: "no", db: "no" });
  const brief = "<!-- layer: knowledge · status: living · verified: 2026-11-01 -->\n# 001 · first — brief\n";
  const s4 = (folder: string) => {
    mkdirSync(join(dir, folder, "slices/001-first"), { recursive: true });
    writeFileSync(join(dir, folder, "slices/001-first/brief.md"), brief);
    const rows = run(dir, {}).rows.filter((r) => r.rule === "S4");
    rmSync(join(dir, folder, "slices"), { recursive: true, force: true });
    return rows;
  };
  expect(s4("docs/records")).toEqual([{ rule: "S4", level: "WARN", msg: 'layer "knowledge" in a record (expected records); set the header to layer: records · status: record' }]);
  expect(s4("docs/_archive")).toEqual([]);
}));

// ST4 reads the Owner items line that names the queue, bulleted or plain; "none open" is 0; the template's placeholder
// line (it starts with `<`) is never read. The fixture's queue has one row.
test("ST4: the count line bulleted or plain, none open read as 0, the placeholder not read", () => inTmp((dir) => {
  cpSync(join(fixtures, "ST4-count-warn"), dir, { recursive: true });
  const f = join(dir, "STATE.md"), base = readFileSync(f, "utf8");
  const line = "- `2` open in docs/OWNER-QUEUE.md; most urgent: OQ-01";
  expect(base).toContain(line);
  const st4 = (l: string) => { writeFileSync(f, base.replace(line, l)); return run(dir).rows.filter((r) => r.rule === "ST4").map((r) => `${r.level} ${r.msg.split(";")[0]}`); };
  const said = (n: number) => [`WARN the Owner items line says ${n} open, but docs/OWNER-QUEUE.md has 1 row(s)`];
  expect(st4(line)).toEqual(said(2));
  expect(st4("`2` open in docs/OWNER-QUEUE.md; most urgent: OQ-01")).toEqual(said(2));
  expect(st4("- none open in docs/OWNER-QUEUE.md")).toEqual(said(0));
  expect(st4("none open in docs/OWNER-QUEUE.md")).toEqual(said(0));
  expect(st4("- `1` open in docs/OWNER-QUEUE.md; most urgent: OQ-01")).toEqual([]);
  expect(st4('- <Standard and Full, one line: "none open in docs/OWNER-QUEUE.md".>')).toEqual([]);
  expect(st4('<Standard and Full, one line: "`<n>` open in docs/OWNER-QUEUE.md", or "none open in docs/OWNER-QUEUE.md".>')).toEqual([]);
}));

// S4 in records compares the whole layer word: a layer that only begins like records still warns.
test("S4 records: a lookalike layer warns, the records layer does not", () => inTmp((dir) => {
  assemble(dir, { profile: "standard", ui: "no", db: "no" });
  mkdirSync(join(dir, "docs/records/slices/001-first"), { recursive: true });
  const s4 = (layer: string) => {
    writeFileSync(join(dir, "docs/records/slices/001-first/brief.md"), `<!-- layer: ${layer} · status: record · verified: 2026-11-01 -->\n# 001 · first — brief\n`);
    return run(dir, {}).rows.filter((r) => r.rule === "S4").map((r) => r.level);
  };
  expect(s4("records")).toEqual([]);
  expect(s4("recorded")).toEqual(["WARN"]);
  expect(s4("recordsx")).toEqual(["WARN"]);
}));
