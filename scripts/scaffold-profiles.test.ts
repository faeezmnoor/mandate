// The scaffold's output per profile, as slice 040 changed it: the settings file with the project's default branch, and
// a settings file the project already has kept byte for byte. Every test writes only under a temporary folder; git
// reads a temporary global configuration (GIT_CONFIG_GLOBAL) that sets init.defaultBranch to trunk.
import { afterAll, expect, test } from "bun:test";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SETTINGS, templateText, withBranch } from "./lib/settings";
import { scan } from "./lib/unfilled";
import { TEMPLATE_TOKENS } from "./lib/template-tokens";

const script = join(import.meta.dir, "scaffold.ts");
const plugin = join(import.meta.dir, "..");
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "scaffold-p-")); dirs.push(d); return d; };
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const gitconfig = join(tmp(), "gitconfig");
writeFileSync(gitconfig, "[init]\n\tdefaultBranch = trunk\n[user]\n\tname = fx\n\temail = fx@example.com\n");
const env = { ...process.env, GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_SYSTEM: "/dev/null" };
const git = (d: string, ...a: string[]) => Bun.spawnSync(["git", "-C", d, ...a], { env });
export const scaffold = (dir: string, profile: string, extra: string[] = [], e: Record<string, string | undefined> = env) => {
  const r = Bun.spawnSync(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", "yes", "--db", "no", "--visibility", "private", ...extra], { env: e });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
const read = (d: string, rel: string) => readFileSync(join(d, rel), "utf8");

test("settings: written at all three profiles, with the branch from git config init.defaultBranch", () => {
  for (const profile of ["minimal", "standard", "full"]) {
    const d = tmp(), r = scaffold(d, profile);
    expect(r.code, r.out).toBe(0);
    expect(read(d, SETTINGS)).toBe(withBranch(templateText(plugin), "trunk"));
    expect(r.out).toContain("settings: default branch trunk (git config init.defaultBranch)");
    expect(r.out).toMatch(/created +\.claude\/settings\.json/);
  }
});

test("settings: the remote's default branch, origin/HEAD, comes before init.defaultBranch", () => {
  const d = tmp();
  git(d, "init", "-q");
  git(d, "commit", "-q", "--allow-empty", "-m", "c1");
  git(d, "update-ref", "refs/remotes/origin/develop", "HEAD");
  git(d, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/develop");
  const r = scaffold(d, "minimal");
  expect(r.out).toContain("settings: default branch develop (the remote's default branch, origin/HEAD)");
  expect(read(d, SETTINGS)).toContain('"Bash(git push * develop *)"');
  expect(read(d, SETTINGS)).not.toContain("trunk");
});

test("settings: a folder inside another repository does not take that repository's origin/HEAD", () => {
  const d = tmp();
  git(d, "init", "-q");
  git(d, "commit", "-q", "--allow-empty", "-m", "c1");
  git(d, "update-ref", "refs/remotes/origin/develop", "HEAD");
  git(d, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/develop");
  const r = scaffold(join(d, "sub"), "minimal");
  expect(r.out).toContain("settings: default branch trunk (git config init.defaultBranch)");
  expect(read(join(d, "sub"), SETTINGS)).not.toContain("develop");
});

// A branch name is written only when plain (letters, digits, . _ / -); any other falls back to main and says so, and the
// file written always parses. Each name comes from a temporary global git configuration (init.defaultBranch).
test("settings: an unusual branch name falls back to main and says so; a plain one is used; the file parses", () => {
  const cases: [string, string][] = [['a"b', "main"], ["x$&y", "main"], ["x$`y", "main"], ["x$'y", "main"], ["release/v2", "release/v2"], ["dev_2.x-rc", "dev_2.x-rc"]];
  for (const [name, want] of cases) {
    const d = tmp(), cfg = join(tmp(), "gitconfig");
    writeFileSync(cfg, `[init]\n\tdefaultBranch = ${JSON.stringify(name)}\n`);
    expect(Bun.spawnSync(["git", "config", "--file", cfg, "init.defaultBranch"]).stdout.toString().trim(), name).toBe(name);
    const r = scaffold(d, "minimal", [], { ...env, GIT_CONFIG_GLOBAL: cfg });
    expect(r.code, r.out).toBe(0);
    const ask: string[] = JSON.parse(read(d, SETTINGS)).permissions.ask;
    expect(ask, name).toContain(`Bash(git push * ${want} *)`);
    expect(r.out).toMatch(/created +\.claude\/settings\.json/);
    if (want === "main") expect(r.out, name).toContain(`settings: default branch main (git config init.defaultBranch is ${JSON.stringify(name)}, not a plain branch name`);
    else expect(r.out).toContain(`settings: default branch ${want} (git config init.defaultBranch)`);
  }
});

test("settings: a symbolic link at .claude/settings.json, dangling or not, is refused and nothing is written through it", () => {
  for (const dangling of [true, false]) {
    const d = tmp(), outside = join(tmp(), "elsewhere.json");
    if (!dangling) writeFileSync(outside, "{}\n");
    mkdirSync(join(d, ".claude"), { recursive: true });
    symlinkSync(outside, join(d, SETTINGS));
    const r = scaffold(d, "minimal");
    expect(r.out).toContain("refused  .claude/settings.json is a symbolic link; the scaffold never writes a settings file through one");
    expect(lstatSync(join(d, SETTINGS)).isSymbolicLink()).toBe(true);
    expect(existsSync(outside) ? readFileSync(outside, "utf8") : null, String(dangling)).toBe(dangling ? null : "{}\n");
  }
});

test("settings: a symbolic link at .claude, dangling or not, is refused and no settings file is written outside", () => {
  for (const dangling of [true, false]) {
    const d = tmp(), outside = join(tmp(), "elsewhere");
    if (!dangling) mkdirSync(outside);
    symlinkSync(outside, join(d, ".claude"));
    const r = scaffold(d, "minimal");
    expect(r.out).toContain("refused  .claude is a symbolic link; the scaffold never writes a settings file through one");
    expect(lstatSync(join(d, ".claude")).isSymbolicLink()).toBe(true);
    expect(existsSync(join(outside, "settings.json")), String(dangling)).toBe(false);
  }
});

test("settings: a branch name from origin/HEAD that is not plain falls back to main and says so; the file parses", () => {
  const d = tmp();
  git(d, "init", "-q");
  git(d, "commit", "-q", "--allow-empty", "-m", "c1");
  git(d, "update-ref", 'refs/remotes/origin/a"b', "HEAD");
  git(d, "symbolic-ref", "refs/remotes/origin/HEAD", 'refs/remotes/origin/a"b');
  expect(git(d, "symbolic-ref", "--short", "refs/remotes/origin/HEAD").stdout.toString().trim()).toBe('origin/a"b');
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(r.out).toContain(`settings: default branch main (the remote's default branch, origin/HEAD is ${JSON.stringify('a"b')}, not a plain branch name`);
  expect(JSON.parse(read(d, SETTINGS)).permissions.ask).toContain("Bash(git push * main *)");
});

test("settings: an existing file is kept byte for byte, and each template rule it lacks is printed", () => {
  const d = tmp(), own = '{\n  "permissions": { "allow": ["Bash(npm test)"], "deny": ["Bash(git push *--force*)"], "ask": ["Bash(npm pu*)"] }\n}\n';
  mkdirSync(join(d, ".claude"), { recursive: true });
  writeFileSync(join(d, SETTINGS), own);
  const r = scaffold(d, "standard");
  expect(read(d, SETTINGS)).toBe(own);
  expect(r.out).toMatch(/kept +\.claude\/settings\.json/);
  const lacks = r.out.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("lacks "));
  expect(lacks).toHaveLength(54);
  expect(lacks).toContain("lacks deny: Bash(git push -f*)");
  expect(lacks).toContain("lacks ask: Bash(git push * trunk)");
  expect(lacks).not.toContain("lacks deny: Bash(git push *--force*)");
  expect(lacks).not.toContain("lacks ask: Bash(npm pu*)");
});

test("settings: an existing file that is not JSON is kept and reported", () => {
  const d = tmp();
  mkdirSync(join(d, ".claude"), { recursive: true });
  writeFileSync(join(d, SETTINGS), "{ not json\n");
  const r = scaffold(d, "minimal");
  expect(read(d, SETTINGS)).toBe("{ not json\n");
  expect(r.out).toContain(".claude/settings.json is not JSON: add the rules of the plugin's templates/.claude/settings.json by hand");
});

// The first commit (R4): the scaffold's verified line warns under ST2 while HEAD has no parent, and fails from the
// second commit; a shallow clone, where every HEAD looks parentless, fails as before.
const lint = (d: string) => {
  const r = Bun.spawnSync(["bun", join(import.meta.dir, "mandate-check.ts"), d], { env });
  const rows = r.stdout.toString().split("\n").filter((l) => l.startsWith("| ")).slice(2).map((l) => l.split("|").map((c) => c.trim()));
  return { code: r.exitCode, rows: rows.map((c) => ({ file: c[1], rule: c[3], level: c[5], msg: c[6] })) };
};
test("first commit: a scaffold committed once lints 0 FAIL with an ST2 WARN; the second commit fails ST2; a depth-1 clone fails", () => {
  const d = tmp();
  expect(scaffold(d, "standard", ["--stack", "Bun, TypeScript"]).code).toBe(0);
  git(d, "init", "-q"); git(d, "add", "."); git(d, "commit", "-q", "-m", "scaffold");
  const one = lint(d);
  expect(one.rows.filter((x) => x.level === "FAIL")).toEqual([]);
  expect(one.rows.filter((x) => x.rule === "ST2").map((x) => x.level)).toEqual(["WARN"]);
  git(d, "commit", "-q", "--allow-empty", "-m", "second");
  expect(lint(d).rows.filter((x) => x.rule === "ST2").map((x) => `${x.level} ${x.msg}`)).toEqual(["FAIL commit 0000000 is not in this repository"]);
  const c = join(tmp(), "clone");
  Bun.spawnSync(["git", "clone", "-q", "--depth", "1", `file://${d}`, c], { env });
  expect(lint(c).rows.filter((x) => x.rule === "ST2").map((x) => x.level)).toEqual(["FAIL"]);
});

// The quick start's own step after the first commit (docs/quick-start.md, section 2), run as written: the line it leaves
// names the commit and says nothing that is no longer true, and ST2 is then silent.
test("first commit: the quick start's sed leaves a true verified line, and ST2 passes after it", () => {
  const d = tmp();
  expect(scaffold(d, "minimal").code).toBe(0);
  expect(read(d, "STATE.md").split("\n")[2]).toMatch(/^verified: \d{4}-\d{2}-\d{2} at 0000000 by scaffold, nothing committed yet; rewrite this line after the first commit$/);
  git(d, "init", "-q"); git(d, "add", "."); git(d, "commit", "-q", "-m", "scaffold");
  const step = read(plugin, "docs/quick-start.md").split("\n").filter((l) => l.startsWith('sed -i.bak "3s/'));
  expect(step).toHaveLength(1);
  expect(Bun.spawnSync(["sh", "-c", `${step[0]} && rm STATE.md.bak`], { cwd: d, env }).exitCode).toBe(0);
  const head = git(d, "rev-parse", "--short", "HEAD").stdout.toString().trim();
  expect(read(d, "STATE.md").split("\n")[2]).toMatch(new RegExp(`^verified: \\d{4}-\\d{2}-\\d{2} at ${head} by scaffold, then the first commit$`));
  git(d, "commit", "-q", "-am", "STATE.md: verified line names the first commit");
  expect(lint(d).rows.filter((x) => x.rule === "ST2")).toEqual([]);
});

// Rule H10 on a fresh scaffold (UI yes, DB no, no --stack): 0 FAIL, and exactly these files warn, once each.
const H10_FILES: Record<string, string[]> = {
  minimal: ["AGENTS.md", "README.md", "STATE.md"],
  standard: ["AGENTS.md", "DESIGN.md", "docs/architecture/overview.md", "docs/decisions/0001-stack.md", "docs/inbox.md", "docs/product/brief.md",
    "docs/README.md", "docs/roadmap.md", "docs/slices/001-first-slice/brief.md", "docs/workflow.md", "README.md", "STATE.md"],
};
H10_FILES.full = [...H10_FILES["standard"], "docs/design/brand.md", "docs/design/components.md", "docs/design/ux-writing.md", "docs/product/flows.md"];
test("H10 on a fresh scaffold: 0 FAIL and one WARN for each file the profile writes with placeholders", () => {
  for (const profile of ["minimal", "standard", "full"]) {
    const d = tmp();
    expect(scaffold(d, profile).code).toBe(0);
    const rows = lint(d).rows;
    expect(rows.filter((x) => x.level === "FAIL"), profile).toEqual([]);
    const h10 = rows.filter((x) => x.rule === "H10");
    expect(h10.every((x) => x.level === "WARN"), profile).toBe(true);
    expect(h10.map((x) => x.file).sort(), profile).toEqual([...H10_FILES[profile]].sort());
  }
});

// Decision 0001 (AC-8): accepted and ruled by the owner when the owner gave the stack, else proposed and waiting on it.
test("decision 0001: accepted with --stack and no placeholder left; proposed and waiting on the owner without it", () => {
  const d = tmp();
  expect(scaffold(d, "standard", ["--stack", "Bun, TypeScript"]).code).toBe(0);
  const rec = read(d, "docs/decisions/0001-stack.md");
  expect(rec).toStartWith("---\nstatus: accepted\n");
  expect(rec).toContain("\ndecision-makers: the owner (ruled by owner)\n");
  expect(rec).toMatch(/^<!-- layer: knowledge · status: frozen · verified: \d{4}-\d\d-\d\d · budget: 80 lines -->$/m);
  expect(rec).toContain("# Build `demo-app` on `Bun, TypeScript`");
  expect(scan(rec).filter((h) => TEMPLATE_TOKENS.has(h.token))).toEqual([]);
  expect(rec).not.toMatch(/<[A-Za-z]/);
  const e = tmp();
  expect(scaffold(e, "standard").code).toBe(0);
  const open = read(e, "docs/decisions/0001-stack.md");
  expect(open).toStartWith("---\nstatus: proposed\n");
  expect(open).toContain("\nwaits-on: the owner's stack answer (new-project step 1)\n");
});

// The decision brief template (AC-10): copied at Standard and Full with the names filled and every date left.
test("brief template: _brief.md at Standard and Full with its headings, names filled, YYYY-MM-DD kept in both decision templates", () => {
  for (const profile of ["minimal", "standard", "full"]) {
    const d = tmp();
    expect(scaffold(d, profile).code).toBe(0);
    if (profile === "minimal") { expect(() => read(d, "docs/decisions/_brief.md")).toThrow(); continue; }
    const b = read(d, "docs/decisions/_brief.md");
    const heads = b.split("\n").filter((l) => /^#{2,3} /.test(l));
    expect(heads).toEqual(["## Context and problem statement", "## Considered options", "### A. `<first option>`",
      "### B. `<second option>`", "## Recommendation", "## Council", "## Decision outcome", "## Consequences"]);
    expect(b).toContain("### B. `<second option>`\n- Pros: `<one line each>`\n- Cons: `<one line each>`\n- What follows: `<one line>`\n");
    expect(b).toContain("\nwaits-on: the owner (OQ-NN)\n");
    expect(b).toContain("\nAnswer by: <the day the work it blocks needs the answer, YYYY-MM-DD> · If no answer comes: the work it blocks waits until the owner rules");
    expect(b.match(/YYYY-MM-DD/g)).toHaveLength(3);
    expect(read(d, "docs/decisions/_template.md")).toContain("\ndate: YYYY-MM-DD\n");
    expect(read(d, "docs/decisions/0001-stack.md")).toMatch(/^date: \d{4}-\d\d-\d\d$/m); // the records the scaffold writes are still dated
  }
});
