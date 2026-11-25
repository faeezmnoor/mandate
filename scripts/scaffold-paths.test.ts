// The scaffold's output per profile, as slice 042 changes it: the Minimal AGENTS.md and CLAUDE.md name no file the
// profile lacks, the audit line sits where rule ST7 reads it, words.md at Standard with UI, the workflow template's
// Roles, Core path and Owner time budget, and a scaffold run after `git init`. Every test writes only under a
// temporary folder; git reads a temporary global configuration (GIT_CONFIG_GLOBAL).
import { afterAll, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "scaffold.ts");
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "scaffold-paths-")); dirs.push(d); return d; };
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const gitconfig = join(tmp(), "gitconfig");
writeFileSync(gitconfig, "[init]\n\tdefaultBranch = main\n[user]\n\tname = fx\n\temail = fx@example.com\n");
const env = { ...process.env, GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_SYSTEM: "/dev/null" };
const scaffold = (dir: string, profile: string, ui = "yes") => {
  const r = Bun.spawnSync(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", ui, "--db", "no", "--visibility", "private"], { env });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
const read = (d: string, rel: string) => readFileSync(join(d, rel), "utf8");
const lint = (d: string) => {
  const r = Bun.spawnSync(["bun", join(import.meta.dir, "mandate-check.ts"), d], { env });
  const rows = r.stdout.toString().split("\n").filter((l) => l.startsWith("| ")).slice(2).map((l) => l.split("|").map((c) => c.trim()));
  return rows.map((c) => ({ file: c[1], rule: c[3], level: c[5], msg: c[6] }));
};

test("Minimal names no file under docs/ in AGENTS.md or CLAUDE.md; Standard names docs/README.md, docs/workflow.md and the owner queue", () => {
  const m = tmp();
  expect(scaffold(m, "minimal").code).toBe(0);
  const agents = read(m, "AGENTS.md"), claude = read(m, "CLAUDE.md");
  expect(agents).not.toMatch(/docs\//);
  expect(claude).not.toMatch(/docs\//);
  expect(agents).toContain("\n2. The open pull request's description: the intake items, gates and decisions of the current work\n");
  expect(agents).toContain("\n- Current state and owner items: STATE.md\n");
  expect(agents).toContain('\n- Profile: minimal. How work runs: the deliver skill, "At the Minimal profile" (without the plugin, `.mandate/RULES.md` section 2).\n');
  expect(claude).toContain("\n- Status: read STATE.md and live-verify; no status-report skill.\n");
  const s = tmp();
  expect(scaffold(s, "standard").code).toBe(0);
  const std = read(s, "AGENTS.md");
  expect(std).toContain("\n2. docs/README.md — where every fact lives\n");
  expect(std).toContain("Workflow declaration: docs/workflow.md.");
  expect(std).toContain("- Current state: STATE.md · Owner items: docs/OWNER-QUEUE.md · Direction: docs/roadmap.md");
  expect(read(s, "CLAUDE.md")).toContain("docs/OWNER-QUEUE.md");
});

test("audit line: in the Minimal AGENTS.md header, next at least 181 days on; not in AGENTS.md at Standard or Full", () => {
  const m = tmp();
  expect(scaffold(m, "minimal").code).toBe(0);
  const head = read(m, "AGENTS.md").split("\n").slice(0, 3).join("\n");
  const [, last, next] = head.match(/audit: last (\d{4}-\d\d-\d\d) · next (\d{4}-\d\d-\d\d)/)!;
  expect(Math.round((Date.parse(next) - Date.parse(last)) / 86400000)).toBeGreaterThanOrEqual(181);
  const rows = lint(m);
  expect(rows.filter((x) => ["ST7", "S6", "S7", "S8"].includes(x.rule))).toEqual([]);
  for (const profile of ["standard", "full"]) {
    const d = tmp();
    expect(scaffold(d, profile).code).toBe(0);
    expect(read(d, "AGENTS.md")).not.toContain("audit:");
    expect(read(d, "docs/README.md")).toMatch(/audit: last \d{4}-\d\d-\d\d · next \d{4}-\d\d-\d\d/);
    expect(lint(d).filter((x) => ["ST7", "S6", "S7"].includes(x.rule)), profile).toEqual([]);
  }
});

// Design at Standard (AC-5, AC-6): words.md is the one docs/design file a Standard project with UI gets; Full copies the
// whole folder once, so no file is printed "kept" and the template-defect exit stays armed.
const designFiles = (d: string) => existsSync(join(d, "docs/design")) ? [...new Bun.Glob("**/*").scanSync({ cwd: join(d, "docs/design") })].sort() : [];
test("words.md at Standard with UI: the only docs/design file, and no S1 row for it", () => {
  const d = tmp();
  const r = scaffold(d, "standard");
  expect(r.code, r.out).toBe(0);
  expect(designFiles(d)).toEqual(["words.md"]);
  expect(lint(d).filter((x) => x.rule === "S1" && x.file === "docs/design/words.md")).toEqual([]);
});
test("words.md not without UI: no docs/design at Standard or Full", () => {
  for (const profile of ["standard", "full"]) {
    const d = tmp();
    expect(scaffold(d, profile, "no").code).toBe(0);
    expect(existsSync(join(d, "docs/design")), profile).toBe(false);
  }
});
test("words.md once at Full: no kept line and 0 kept", () => {
  const d = tmp();
  const r = scaffold(d, "full");
  expect(r.code, r.out).toBe(0);
  expect(designFiles(d)).toContain("words.md");
  expect(r.out).not.toMatch(/^kept /m);
  expect(r.out).toMatch(/\d+ created, 0 kept\./);
});

// A scaffold run after `git init`, with nothing committed (AC-13): exit 0 and one ST2 WARN that says what to do; the
// first commit then warns as before.
test("git init before the scaffold: exit 0, 0 FAIL and one ST2 WARN while nothing is committed", () => {
  const d = tmp();
  expect(Bun.spawnSync(["git", "-C", d, "init", "-q"], { env }).exitCode).toBe(0);
  const r = scaffold(d, "standard");
  expect(r.code, r.out).toBe(0);
  expect(r.out).toMatch(/\| ST2 \| [^|]+\| WARN \| the scaffold's verified line, nothing committed yet: after the first commit put its short hash in place of 0000000 and commit; from the second commit ST2 fails \|/);
  const rows = lint(d);
  expect(rows.filter((x) => x.level === "FAIL")).toEqual([]);
  expect(rows.filter((x) => x.rule === "ST2").map((x) => x.level)).toEqual(["WARN"]);
});

// The workflow template (AC-10): the Roles heading, the core path and the owner's weekly time budget; viewports live
// in DESIGN.md only.
test("workflow template: Roles, Core path and Owner time budget, and no Viewports line", () => {
  const d = tmp();
  expect(scaffold(d, "standard").code).toBe(0);
  const lines = read(d, "docs/workflow.md").split("\n");
  expect(lines).toContain("## Roles");
  expect(lines).not.toContain("## Roster");
  expect(lines.filter((l) => l.startsWith("- Core path"))).toHaveLength(1);
  expect(lines.filter((l) => l.startsWith("- Owner time budget"))).toHaveLength(1);
  expect(lines.filter((l) => l.includes("Viewports:"))).toEqual([]);
});
