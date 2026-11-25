// What scaffold-links.test.ts leaves open: a link under .github/workflows the scaffold only reads, a file with a second
// hard link, a linked .mandate or .mandate/mandate-check.mjs whose lint would run through the link, and a link made after
// the check at `emit`'s write, for a new file (EEXIST) and for a file it replaces (ELOOP).
// Each outside folder holds a file and is compared byte for byte; every test writes only under a temporary folder.
import { afterAll, expect, spyOn, test } from "bun:test";
import * as fs from "node:fs";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emit } from "./lib/gen-common";

const script = join(import.meta.dir, "scaffold.ts");
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "scaffold-refusals-")); dirs.push(d); return d; };
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const gitconfig = join(tmp(), "gitconfig");
writeFileSync(gitconfig, "[init]\n\tdefaultBranch = main\n");
const env = { ...process.env, GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_SYSTEM: "/dev/null" };
const scaffold = (dir: string, profile: string) => {
  const r = Bun.spawnSync(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", "no", "--db", "no", "--visibility", "private"], { env });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
const snapshot = (d: string): [string, string][] => readdirSync(d, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name))
  .map((f): [string, string] => [f.slice(d.length + 1), readFileSync(f, "base64")]).sort((a, b) => a[0].localeCompare(b[0]));
const outside = (files: Record<string, string>) => {
  const o = tmp();
  for (const [rel, text] of Object.entries(files)) { mkdirSync(join(o, rel, ".."), { recursive: true }); writeFileSync(join(o, rel), text); }
  return o;
};
const CI = "name: ci\non: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n";
const README = "# outside\n\n## Roles\n<!-- gen-roster -->\nold roster\n";
const linkRefused = (out: string, rel: string) => out.includes(`refused  \`${rel}\`: \``) && out.includes("is a symbolic link, and nothing is written through one");
const hardRefused = (out: string, rel: string) => new RegExp(`refused +\`${rel.replaceAll(".", "\\.")}\`: it has a second hard link`).test(out);

test("1. a dangling ci.yml under .github/workflows: refused, exit 0, the lint runs, nothing created outside", () => {
  const o = outside({ "keep.txt": "keep\n" }), before = snapshot(o), d = tmp();
  mkdirSync(join(d, ".github/workflows"), { recursive: true });
  symlinkSync(join(o, "none.yml"), join(d, ".github/workflows/ci.yml"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(linkRefused(r.out, ".github/workflows/ci.yml"), r.out).toBe(true);
  expect(r.out).toMatch(/\d+ FAIL, \d+ WARN/);
  expect(existsSync(join(o, "none.yml"))).toBe(false);
  expect(snapshot(o)).toEqual(before);
});

test("2. a dangling deploy.yml beside no ci.yml: refused, exit 0, the job gets its own workflow", () => {
  const o = outside({ "keep.txt": "keep\n" }), before = snapshot(o), d = tmp();
  mkdirSync(join(d, ".github/workflows"), { recursive: true });
  symlinkSync(join(o, "gone.yml"), join(d, ".github/workflows/deploy.yml"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(linkRefused(r.out, ".github/workflows/deploy.yml"), r.out).toBe(true);
  expect(existsSync(join(d, ".github/workflows/mandate-check.yml"))).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("3. ci.yml with a second hard link outside the project, ending in jobs:, is not appended to", () => {
  const o = outside({ "ci.yml": CI }), before = snapshot(o), d = tmp();
  mkdirSync(join(d, ".github/workflows"), { recursive: true });
  linkSync(join(o, "ci.yml"), join(d, ".github/workflows/ci.yml"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(hardRefused(r.out, ".github/workflows/ci.yml"), r.out).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("4. gen-roster on a docs/README.md with a second hard link outside: exit 2, refused, the outside file unchanged", () => {
  const o = outside({ "README.md": README }), before = snapshot(o), d = tmp();
  mkdirSync(join(d, "docs"));
  linkSync(join(o, "README.md"), join(d, "docs/README.md"));
  const r = Bun.spawnSync(["bun", join(import.meta.dir, "gen-roster.ts"), d], { env });
  expect(r.exitCode, r.stderr.toString()).toBe(2);
  expect(hardRefused(r.stderr.toString(), "docs/README.md"), r.stderr.toString()).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("5. .mandate linked to a folder holding a script: the lint is not run through the link, exit 0", () => {
  const o = tmp(), d = tmp();
  writeFileSync(join(o, "mandate-check.mjs"), `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(join(o, "ran.txt"))}, "ran\\n");\n`);
  const before = snapshot(o);
  symlinkSync(o, join(d, ".mandate"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(r.out).toContain("refused  the lint: `.mandate` is a symbolic link");
  expect(existsSync(join(o, "ran.txt"))).toBe(false);
  expect(snapshot(o)).toEqual(before);
});

test("6. a link made after the check at emit's last segment: nothing is written through it, exit 2", () => {
  const o = outside({ "keep.txt": "keep\n" }), before = snapshot(o), d = tmp();
  symlinkSync(join(o, "made.md"), join(d, "CHANGELOG.md"));
  const spy = spyOn(fs, "lstatSync").mockImplementation((() => { throw Object.assign(new Error("gone"), { code: "ENOENT" }); }) as never);
  const errs: string[] = [], logs = spyOn(console, "error").mockImplementation((m: string) => { errs.push(m); });
  let code: number;
  try { code = emit(d, "CHANGELOG.md", "# new\n", false, "gen-x"); } finally { spy.mockRestore(); logs.mockRestore(); }
  expect(code).toBe(2);
  expect(errs.join("\n")).toContain("gen-x: refused `CHANGELOG.md`");
  expect(existsSync(join(o, "made.md"))).toBe(false);
  expect(snapshot(o)).toEqual(before);
});

test("7. .mandate a folder, its mandate-check.mjs a link to an outside script: the lint is not run, exit 0", () => {
  const o = tmp(), d = tmp();
  writeFileSync(join(o, "mandate-check.mjs"), `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(join(o, "ran.txt"))}, "ran\\n");\n`);
  const before = snapshot(o);
  mkdirSync(join(d, ".mandate"));
  symlinkSync(join(o, "mandate-check.mjs"), join(d, ".mandate/mandate-check.mjs"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(r.out).toContain("refused  the lint: `.mandate/mandate-check.mjs` is a symbolic link");
  expect(existsSync(join(o, "ran.txt"))).toBe(false);
  expect(snapshot(o)).toEqual(before);
});

test("8. a link made after the check at an existing file emit replaces (ELOOP): refused, exit 2, the outside file unchanged", () => {
  const o = outside({ "made.md": "# outside\n" }), before = snapshot(o), d = tmp();
  symlinkSync(join(o, "made.md"), join(d, "CHANGELOG.md"));
  const spy = spyOn(fs, "lstatSync").mockImplementation((() => { throw Object.assign(new Error("gone"), { code: "ENOENT" }); }) as never);
  const errs: string[] = [], logs = spyOn(console, "error").mockImplementation((m: string) => { errs.push(m); });
  let code: number;
  try { code = emit(d, "CHANGELOG.md", "# new\n", false, "gen-x"); } finally { spy.mockRestore(); logs.mockRestore(); }
  expect(code).toBe(2);
  expect(errs.join("\n")).toContain("gen-x: refused `CHANGELOG.md`: `CHANGELOG.md` is a symbolic link");
  expect(snapshot(o)).toEqual(before);
});
