// fleet-check (A22): one row per repository with declared version, bundle version, both lint results and STATE age.
import { expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "fleet-check.ts");
const fx = join(import.meta.dir, "fixtures");
const run = (args: string[], env: Record<string, string> = {}) =>
  Bun.spawnSync(["bun", script, ...args], { env: { ...process.env, STANDARD_GEN_DATE: "2026-11-11", ...env } });
const rows = (out: string) => out.split("\n").filter((l) => l.startsWith("| ")).slice(1).filter((l) => !l.startsWith("| ---")).map((l) => l.split("|").map((c) => c.trim()).slice(1, -1));

function repo(withBundle: boolean) {
  const d = join(mkdtempSync(join(tmpdir(), "fleet-")), "demo");
  cpSync(join(fx, "pass-minimal"), d, { recursive: true });
  if (withBundle) {
    mkdirSync(join(d, ".standard"));
    writeFileSync(join(d, ".standard/standard-check.mjs"), "// standard-check-version: 1.1.0\nconsole.log('\\n0 FAIL, 2 WARN');\n");
  }
  return d;
}

test("prints declared version, bundle version, both lint summaries and STATE age", () => {
  const d = repo(true);
  const r = run([d]);
  expect(r.exitCode).toBe(0);
  const [row] = rows(r.stdout.toString());
  expect(row[0]).toBe("demo");
  expect(row[1]).toBe("0.8.0");
  expect(row[2]).toBe("1.1.0");
  expect(row[3]).toBe("0 FAIL, 2 WARN");
  expect(row[4]).toMatch(/^\d+ FAIL, \d+ WARN$/);
  expect(row[5]).toBe("36");
});

test("reads a list file (comments and blanks skipped), marks a missing repository and a repository without a bundle", () => {
  const d = repo(false);
  const list = join(mkdtempSync(join(tmpdir(), "fleet-list-")), "repos.txt");
  writeFileSync(list, `# fleet\n${d}\n\n${join(d, "../nope")}\n`);
  const out = run([list]).stdout.toString();
  const rs = rows(out);
  expect(rs).toHaveLength(2);
  expect(rs[0][2]).toBe("none");
  expect(rs[0][3]).toBe("no bundle");
  expect(rs[1]).toEqual(["nope", "missing", "—", "—", "—", "—"]);
});

test("is read-only: a repository without STATE.md stays without one", () => {
  const d = repo(false);
  Bun.spawnSync(["rm", join(d, "STATE.md")]);
  const [row] = rows(run([d]).stdout.toString());
  expect(row[5]).toBe("no verified line");
  expect(existsSync(join(d, "STATE.md"))).toBe(false);
});

test("no arguments: usage, exit 2", () => expect(run([]).exitCode).toBe(2));

// The models table's verified date is printed and warns past 90 days (a model upgrade is a harness-audit trigger).
test("prints models-verified with its age; 90 days is quiet, 91 warns, a missing or lookalike line warns", () => {
  const f = join(mkdtempSync(join(tmpdir(), "fleet-models-")), "workflow-models.md");
  const first = (text: string) => { writeFileSync(f, text); return run([repo(false)], { STANDARD_MODELS_FILE: f }).stdout.toString().split("\n")[0]; };
  expect(first("# Models\n\nmodels-verified: 2026-08-13\n")).toBe("models-verified: 2026-08-13 (90 days)");
  expect(first("# Models\n\nmodels-verified: 2026-08-12\n")).toMatch(/^WARN models-verified: 2026-08-12 \(91 days, limit 90\)/);
  expect(first("# Models\n")).toMatch(/^WARN models-verified: no date/);
  expect(first("# Models\nold-models-verified: 2026-11-11\n")).toMatch(/^WARN models-verified: no date/);
});

test("the standard's own models table carries a models-verified date", () => {
  const out = run([repo(false)]).stdout.toString().split("\n")[0];
  expect(out).toMatch(/^(WARN )?models-verified: \d{4}-\d\d-\d\d /);
});
