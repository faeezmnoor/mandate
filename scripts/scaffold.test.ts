import { afterAll, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "scaffold.ts");
const version = readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim();
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "scaffold-")); dirs.push(d); return d; };
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

const run = (dir: string, profile: string, ui = "yes", db = "yes", extra: string[] = []) =>
  Bun.spawnSync(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", ui, "--db", db, "--visibility", "private", "--stack", "Bun, TypeScript", ...extra]);
const summary = (r: { stdout: Buffer }) => r.stdout.toString().match(/(\d+) FAIL, (\d+) WARN/)!;

const MINIMAL = ["README.md", "AGENTS.md", "CLAUDE.md", "STATE.md", ".mandate/mandate-check.mjs", ".mandate/VERSION", ".github/workflows/ci.yml"];
const STANDARD = ["CHANGELOG.md", "docs/README.md", "docs/OWNER-QUEUE.md", "docs/roadmap.md", "docs/workflow.md", "docs/inbox.md", "docs/lessons.md",
  "docs/product/brief.md", "docs/architecture/overview.md", "docs/decisions/0001-stack.md", "docs/slices/.gitkeep", "docs/records/.gitkeep", "docs/records/measurements.csv", "docs/records/improve/_template.md",
  ".claude/rules/README.md", "docs/slices/001-first-slice/brief.md"];

/** docs/ markdown files (templates excepted) with no `<!-- layer: ... -->` comment in their first twelve lines. */
function headerless(dir: string) {
  return [...new Bun.Glob("docs/**/*.md").scanSync({ cwd: dir })]
    .filter((f) => !/\/_template\.md$/.test(f) && !/\/_template\//.test(f))
    .filter((f) => !readFileSync(join(dir, f), "utf8").split("\n").slice(0, 12).some((l) => /^<!-- layer: /.test(l)));
}

test("Minimal: five files plus lint and CI, no docs/, lint 0 FAIL", () => {
  const d = tmp();
  const r = run(d, "minimal");
  expect(r.exitCode).toBe(0);
  for (const f of MINIMAL) expect(existsSync(join(d, f))).toBe(true);
  expect(existsSync(join(d, "docs"))).toBe(false);
  expect(existsSync(join(d, "DESIGN.md"))).toBe(false);
  expect(summary(r)[1]).toBe("0");
  const agents = readFileSync(join(d, "AGENTS.md"), "utf8");
  expect(agents).toContain(`mandate: ${version} · profile: minimal · ui: yes · db: yes · verified: `);
  expect(agents).toContain("# AGENTS.md — demo-app");
  expect(agents).toContain("Runtime and package manager: Bun, TypeScript");
  expect(readFileSync(join(d, ".mandate/VERSION"), "utf8").trim()).toBe(version);
});

test("Standard with UI and DB: Standard set plus DESIGN.md and schema.md, every docs file has a header, lint 0 FAIL", () => {
  const d = tmp();
  const r = run(d, "standard");
  expect(r.exitCode).toBe(0);
  for (const f of [...MINIMAL, ...STANDARD, "DESIGN.md", "docs/architecture/schema.md"]) expect(existsSync(join(d, f))).toBe(true);
  for (const f of ["docs/architecture/code-map.md", "docs/product/flows.md", "docs/design", "docs/runbooks"]) expect(existsSync(join(d, f))).toBe(false);
  expect(headerless(d)).toEqual([]);
  expect(summary(r)[1]).toBe("0");
  const readme = readFileSync(join(d, "docs/README.md"), "utf8");
  expect(readme).toContain(`Harness: mandate ${version} · Profile: standard · UI: yes · DB: yes · Visibility: private`);
  expect(readme).toContain("| 0001 | Stack and runtime | proposed |");
  expect(readme).toMatch(/^Harness audit .*audit: last \d{4}-\d\d-\d\d · next \d{4}-\d\d-\d\d$/m);
  const [, last, next] = readme.match(/audit: last (\S+) · next (\S+)/)!;
  expect(Math.round((Date.parse(next) - Date.parse(last)) / 86400000)).toBeGreaterThanOrEqual(181);
  const slice = readFileSync(join(d, "docs/slices/001-first-slice/brief.md"), "utf8");
  expect(slice).toContain("# 001 · first-slice");
  expect(slice).toContain("Status: PLANNING");
  expect(readFileSync(join(d, "docs/OWNER-QUEUE.md"), "utf8")).not.toContain("OQ-01");
});

test("Standard without UI or DB adds neither DESIGN.md nor schema.md", () => {
  const d = tmp();
  const r = run(d, "standard", "no", "no");
  expect(r.exitCode).toBe(0);
  expect(existsSync(join(d, "DESIGN.md"))).toBe(false);
  expect(existsSync(join(d, "docs/architecture/schema.md"))).toBe(false);
  expect(summary(r)[1]).toBe("0");
});

test("Full with UI and DB: flows, design pages, runbooks, code-map and schema placeholders; lint 0 FAIL", () => {
  const d = tmp();
  const r = run(d, "full");
  expect(r.exitCode).toBe(0);
  for (const f of [...STANDARD, "DESIGN.md", "docs/product/flows.md", "docs/design/ux-writing.md", "docs/design/words.md", "docs/design/brand.md",
    "docs/design/components.md", "docs/runbooks/_template.md", "docs/architecture/code-map.md", "docs/architecture/schema.md"]) expect(existsSync(join(d, f))).toBe(true);
  expect(headerless(d)).toEqual([]);
  expect(readFileSync(join(d, "docs/architecture/code-map.md"), "utf8")).toMatch(/generated: code @ 0{7} /);
  expect(summary(r)[1]).toBe("0");
});

test("a second run keeps every file and changes nothing", () => {
  const d = tmp();
  run(d, "standard");
  const before = new Map([...new Bun.Glob("**/*").scanSync({ cwd: d, dot: true, onlyFiles: true })].map((f) => [f, readFileSync(join(d, f), "utf8")]));
  const r = run(d, "standard");
  const out = r.stdout.toString();
  expect(r.exitCode).toBe(0);
  expect(out).toMatch(/\b0 created, \d+ kept/);
  expect(out).not.toMatch(/^created /m);
  for (const [f, text] of before) expect(readFileSync(join(d, f), "utf8")).toBe(text);
});

test("an existing file is kept with its content, and an existing ci.yml gains the mandate-check job", () => {
  const d = tmp();
  writeFileSync(join(d, "README.md"), "mine\n");
  mkdirSync(join(d, ".github/workflows"), { recursive: true });
  writeFileSync(join(d, ".github/workflows/ci.yml"), "name: ci\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n");
  const r = run(d, "minimal");
  expect(r.stdout.toString()).toMatch(/^kept\s+README.md$/m);
  expect(readFileSync(join(d, "README.md"), "utf8")).toBe("mine\n");
  const ci = readFileSync(join(d, ".github/workflows/ci.yml"), "utf8");
  expect(ci).toContain("  test:");
  expect(ci).toContain("  mandate-check:\n    name: mandate-check");
  expect(ci).not.toContain("lint-report");
  expect(run(d, "minimal").stdout.toString().match(/mandate-check:/g)).toBeNull();
  expect(readFileSync(join(d, ".github/workflows/ci.yml"), "utf8").match(/mandate-check:/g)!.length).toBe(1);
});

test("bad arguments exit 2 and write nothing", () => {
  const d = join(tmp(), "never");
  const r = Bun.spawnSync(["bun", script, d, "--profile", "huge", "--name", "x", "--ui", "yes", "--db", "no", "--visibility", "public"]);
  expect(r.exitCode).toBe(2);
  expect(existsSync(d)).toBe(false);
});

test("no committed template or script carries a home path or e-mail address from the scaffold output", () => {
  const d = tmp();
  run(d, "full");
  for (const f of new Bun.Glob("**/*.md").scanSync({ cwd: d })) {
    const t = readFileSync(join(d, f), "utf8");
    expect(t).not.toMatch(/\/Users\/|\/home\/[a-z]/);
    expect(t).not.toMatch(/[\w.+-]+@(?!example\.com)[\w-]+\.[a-z]{2,}/);
  }
});

// The CI template's build job is a placeholder: its verification step runs AGENTS.md section 2's full verification
// command, or passes with a notice while that line still holds the template's placeholder. No npm step remains.
const verifyStep = (ci: string) => {
  const lines = ci.split("\n");
  const at = lines.findIndex((l) => l.includes("name: Full verification"));
  const body: string[] = [];
  for (const l of lines.slice(at + 2)) { if (!l.startsWith("          ")) break; body.push(l.slice(10)); }
  return body.join("\n");
};
test("the CI template names its profile honestly, has no npm step, and its verification passes on a fresh scaffold", () => {
  for (const profile of ["minimal", "standard", "full"]) {
    const d = tmp();
    run(d, profile);
    const ci = readFileSync(join(d, ".github/workflows/ci.yml"), "utf8");
    expect(ci).not.toMatch(/npm/i);
    expect(ci.split("\n")[0]).not.toMatch(/minimal-profile/i);
    const step = verifyStep(ci);
    expect(step).toContain("AGENTS.md");
    const fresh = Bun.spawnSync(["/bin/bash", "-e", "-c", step], { cwd: d });
    expect(fresh.exitCode).toBe(0);
    expect(fresh.stdout.toString()).toContain("::notice");
    const agents = readFileSync(join(d, "AGENTS.md"), "utf8");
    writeFileSync(join(d, "AGENTS.md"), agents.replace(/(Full verification[^`]*`)[^`]*`/, "$1false`"));
    expect(Bun.spawnSync(["/bin/bash", "-e", "-c", step], { cwd: d }).exitCode).not.toBe(0);
    writeFileSync(join(d, "AGENTS.md"), agents.replace(/(Full verification[^`]*`)[^`]*`/, "$1echo declared-ran`"));
    expect(Bun.spawnSync(["/bin/bash", "-e", "-c", step], { cwd: d }).stdout.toString()).toContain("declared-ran");
  }
});
