// fleet-check (A22): one row per repository with declared version, bundle version, both lint results and STATE age.
import { expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "fleet-check.ts");
const fx = join(import.meta.dir, "fixtures");
const run = (args: string[], env: Record<string, string> = {}) =>
  Bun.spawnSync(["bun", script, ...args], { env: { ...process.env, MANDATE_GEN_DATE: "2026-11-11", ...env } });
const rows = (out: string) => out.split("\n").filter((l) => l.startsWith("| ")).slice(1).filter((l) => !l.startsWith("| ---")).map((l) => l.split("|").map((c) => c.trim()).slice(1, -1));

function repo(withBundle: boolean) {
  const d = join(mkdtempSync(join(tmpdir(), "fleet-")), "demo");
  cpSync(join(fx, "pass-minimal"), d, { recursive: true });
  if (withBundle) {
    mkdirSync(join(d, ".mandate"));
    writeFileSync(join(d, ".mandate/mandate-check.mjs"), "// mandate-check-version: 1.1.0\nconsole.log('\\n0 FAIL, 2 WARN');\n");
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
  expect(rs[1]).toEqual(["nope", "missing", "—", "—", "—", "—", "—", "—"]);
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
  const first = (text: string) => { writeFileSync(f, text); return run([repo(false)], { MANDATE_MODELS_FILE: f }).stdout.toString().split("\n")[0]; };
  expect(first("# Models\n\nmodels-verified: 2026-08-13\n")).toBe("models-verified: 2026-08-13 (90 days)");
  expect(first("# Models\n\nmodels-verified: 2026-08-12\n")).toMatch(/^WARN models-verified: 2026-08-12 \(91 days, limit 90\)/);
  expect(first("# Models\n")).toMatch(/^WARN models-verified: no date/);
  expect(first("# Models\nold-models-verified: 2026-11-11\n")).toMatch(/^WARN models-verified: no date/);
});

test("Mandate's own models table carries a models-verified date", () => {
  const out = run([repo(false)]).stdout.toString().split("\n")[0];
  expect(out).toMatch(/^(WARN )?models-verified: \d{4}-\d\d-\d\d /);
});

// Open owner items (the queue's rows; at Minimal, STATE.md's Owner items lines) and the last cold-start test, a WARN past 35 days.
test("owner items and last cold-start", () => {
  const d = repo(false);
  mkdirSync(join(d, "docs"), { recursive: true });
  const head = "| Id | Item | Why only you | Blocked until you act | Do exactly | Decision page | Since |\n| --- | --- | --- | --- | --- | --- | --- |\n";
  const row = (id: string) => `| ${id} | an item | a reason | a step | reply | [page](https://example.com/d) | 2026-11-01 |\n`;
  writeFileSync(join(d, "docs/OWNER-QUEUE.md"), `# Owner queue\n\n${head}${row("OQ-01")}${row("OQ-02")}`);
  const state = join(d, "STATE.md");
  writeFileSync(state, readFileSync(state, "utf8").replace(/Last cold-start test: [^\n]*/, "Last cold-start test: 2026-10-02, pass on both tiers."));
  const [busy] = rows(run([d]).stdout.toString());
  expect(busy.slice(6)).toEqual(["2", "WARN 2026-10-02 pass (40 days, limit 35)"]);
  writeFileSync(state, readFileSync(state, "utf8").replace("2026-10-02", "2026-11-01"));
  expect(rows(run([d]).stdout.toString())[0][7]).toBe("2026-11-01 pass (10 days)");
  const [quiet] = rows(run([repo(false)]).stdout.toString());
  expect(quiet.slice(6)).toEqual(["0", "none recorded"]);
});

// A queue that is a folder ends no report; at Standard without a queue, STATE.md's pointer line is not an owner item;
// the cold-start limit is more than 35 days: 35 is quiet, 36 warns.
test("owner items: a queue that is a folder, a Standard project without a queue; cold-start 35 and 36 days", () => {
  const folder = repo(false);
  mkdirSync(join(folder, "docs/OWNER-QUEUE.md"), { recursive: true });
  const standard = join(mkdtempSync(join(tmpdir(), "fleet-")), "standard");
  cpSync(join(fx, "ST4-count-warn"), standard, { recursive: true });
  Bun.spawnSync(["rm", join(standard, "docs/OWNER-QUEUE.md")]);
  expect(readFileSync(join(standard, "STATE.md"), "utf8")).toContain("- `2` open in docs/OWNER-QUEUE.md");
  const r = run([folder, standard, repo(false)]);
  expect(r.exitCode).toBe(0);
  const rs = rows(r.stdout.toString());
  expect(rs.map((x) => x[6])).toEqual(["0", "—", "0"]); // the folder is skipped: at Minimal the count is STATE.md's list lines
  const d = repo(false), state = join(d, "STATE.md"), text = readFileSync(state, "utf8");
  const cold = (date: string) => { writeFileSync(state, text.replace(/Last cold-start test: [^\n]*/, `Last cold-start test: ${date}, pass.`)); return rows(run([d]).stdout.toString())[0][7]; };
  expect(cold("2026-10-07")).toBe("2026-10-07 pass (35 days)");
  expect(cold("2026-10-06")).toBe("WARN 2026-10-06 pass (36 days, limit 35)");
});

// The queue is read only when it is a regular file: a FIFO there would hang the read, so a queue that is a link to a
// device is not read either; at Minimal the count is then STATE.md's own list lines.
test("owner items: a queue that is not a regular file is not read", () => {
  const d = repo(false), state = join(d, "STATE.md");
  mkdirSync(join(d, "docs"), { recursive: true });
  symlinkSync("/dev/null", join(d, "docs/OWNER-QUEUE.md"));
  writeFileSync(state, readFileSync(state, "utf8").replace(/## Owner items\n[^\n]*\n/, "## Owner items\n- Choose a licence\n"));
  const r = run([d]);
  expect(r.exitCode).toBe(0);
  expect(rows(r.stdout.toString())[0][6]).toBe("1");
});
