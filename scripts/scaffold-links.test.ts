// Nothing the scaffold or a generator it runs writes goes through a symbolic link below the target (AC-12, AC-19): every
// path segment below the target is checked before a write, a new file is written with `wx` and a replaced one opened
// with O_NOFOLLOW, so a link made after the check fails too. Each outside folder holds a file and is compared byte for
// byte before and after. Every test writes only under a temporary folder.
import { afterAll, expect, test } from "bun:test";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeNew, writeOver } from "./lib/gen-common";

const script = join(import.meta.dir, "scaffold.ts");
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "scaffold-links-")); dirs.push(d); return d; };
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const gitconfig = join(tmp(), "gitconfig");
writeFileSync(gitconfig, "[init]\n\tdefaultBranch = main\n");
const env = { ...process.env, GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_SYSTEM: "/dev/null" };
const scaffold = (dir: string, profile: string, ui = "no", db = "no") => {
  const r = Bun.spawnSync(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", ui, "--db", db, "--visibility", "private"], { env });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
/** Every file under `d` with its bytes, sorted: an outside folder must read the same after a run. */
const snapshot = (d: string): [string, string][] => readdirSync(d, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name))
  .map((f): [string, string] => [f.slice(d.length + 1), readFileSync(f, "base64")]).sort((a, b) => a[0].localeCompare(b[0]));
/** An outside folder holding the given files. */
const outside = (files: Record<string, string>) => {
  const o = tmp();
  for (const [rel, text] of Object.entries(files)) { mkdirSync(join(o, rel, ".."), { recursive: true }); writeFileSync(join(o, rel), text); }
  return o;
};
const README = "# outside\n\n## Decisions\n<!-- gen-decision-index -->\nold index\n\n## Roles\n<!-- gen-roster -->\nold roster\n";
const CI = "name: ci\non: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n";
const refused = (out: string, rel: string) => new RegExp(`refused +\`${rel.replaceAll(".", "\\.")}\`: \`[^\`]+\` is a symbolic link, and nothing is written through one`).test(out);

test("1. a dangling link at README.md (Minimal) is refused and its target is not created", () => {
  const o = outside({ "keep.txt": "keep\n" }), before = snapshot(o), d = tmp();
  symlinkSync(join(o, "missing.md"), join(d, "README.md"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(refused(r.out, "README.md"), r.out).toBe(true);
  expect(existsSync(join(o, "missing.md"))).toBe(false);
  expect(snapshot(o)).toEqual(before);
});

test("2. docs linked at Standard: neither the scaffold nor its generators write into the outside folder", () => {
  const o = outside({ "README.md": README }), before = snapshot(o), d = tmp();
  symlinkSync(o, join(d, "docs"));
  const r = scaffold(d, "standard");
  expect(r.code, r.out).toBe(0);
  expect(refused(r.out, "docs/OWNER-QUEUE.md"), r.out).toBe(true);
  expect(r.out).toMatch(/gen-roster\.ts: exit 2 gen-roster: refused/);
  expect(snapshot(o)).toEqual(before);
});

test("3. docs linked at Full with UI, DB, a code file and a migration: the outside folder is unchanged", () => {
  const o = outside({ "README.md": README, "architecture/keep.md": "keep\n" }), before = snapshot(o), d = tmp();
  symlinkSync(o, join(d, "docs"));
  mkdirSync(join(d, "src")); writeFileSync(join(d, "src/index.ts"), "export const a = 1;\n");
  mkdirSync(join(d, "supabase/migrations"), { recursive: true });
  writeFileSync(join(d, "supabase/migrations/0001_init.sql"), "create table items (id bigint primary key);\n");
  const r = scaffold(d, "full", "yes", "yes");
  expect(r.code, r.out).toBe(0);
  expect(r.out).toMatch(/gen-code-map\.ts: exit 2 gen-code-map: refused/);
  expect(r.out).toMatch(/gen-schema\.ts: exit 2 gen-schema: refused/);
  expect(snapshot(o)).toEqual(before);
});

test("4. .claude linked: the settings file and .claude/rules are refused", () => {
  const o = outside({ "keep.txt": "keep\n" }), before = snapshot(o), d = tmp();
  symlinkSync(o, join(d, ".claude"));
  const r = scaffold(d, "standard");
  expect(r.code, r.out).toBe(0);
  expect(refused(r.out, ".claude/rules/README.md"), r.out).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("5. .github/workflows/ci.yml linked to an outside file whose last key is jobs: is not appended to", () => {
  const o = outside({ "ci.yml": CI }), before = snapshot(o), d = tmp();
  mkdirSync(join(d, ".github/workflows"), { recursive: true });
  symlinkSync(join(o, "ci.yml"), join(d, ".github/workflows/ci.yml"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(refused(r.out, ".github/workflows/ci.yml"), r.out).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("6. .github linked, holding workflows/ci.yml that ends in jobs: (the update path): refused", () => {
  const o = outside({ "workflows/ci.yml": CI }), before = snapshot(o), d = tmp();
  symlinkSync(o, join(d, ".github"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(refused(r.out, ".github/workflows/ci.yml"), r.out).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("7. .github linked, holding only a README (the new-file path): refused", () => {
  const o = outside({ "README.md": "# outside\n" }), before = snapshot(o), d = tmp();
  symlinkSync(o, join(d, ".github"));
  const r = scaffold(d, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(refused(r.out, ".github/workflows/ci.yml"), r.out).toBe(true);
  expect(snapshot(o)).toEqual(before);
});

test("8. the target given through a link scaffolds normally: nothing refused, files written", () => {
  const real = tmp(), via = join(tmp(), "via");
  symlinkSync(real, via);
  const r = scaffold(via, "minimal");
  expect(r.code, r.out).toBe(0);
  expect(r.out).not.toContain("refused");
  expect(r.out).toMatch(/\d+ created, 0 kept\./);
  for (const f of ["README.md", "AGENTS.md", ".claude/settings.json", ".github/workflows/ci.yml"]) expect(existsSync(join(real, f)), f).toBe(true);
});

test("9. gen-roster alone on a root whose docs is linked: exit 2, refused, the outside folder unchanged", () => {
  const o = outside({ "README.md": README }), before = snapshot(o), d = tmp();
  symlinkSync(o, join(d, "docs"));
  const r = Bun.spawnSync(["bun", join(import.meta.dir, "gen-roster.ts"), d], { env });
  expect(r.exitCode).toBe(2);
  expect(r.stderr.toString()).toContain("gen-roster: refused `docs/README.md`: `docs` is a symbolic link");
  expect(snapshot(o)).toEqual(before);
});

test("10. the writers on a link at the last segment: EEXIST for a new file, ELOOP for a replaced one, nothing written", () => {
  const o = outside({ "file.md": "outside\n" }), before = snapshot(o), d = tmp();
  symlinkSync(join(o, "file.md"), join(d, "live.md"));
  symlinkSync(join(o, "gone.md"), join(d, "dangling.md"));
  const code = (f: () => void) => { try { f(); return "written"; } catch (e) { return (e as NodeJS.ErrnoException).code; } };
  expect(code(() => writeNew(join(d, "live.md"), "x\n"))).toBe("EEXIST");
  expect(code(() => writeNew(join(d, "dangling.md"), "x\n"))).toBe("EEXIST");
  expect(code(() => writeOver(join(d, "live.md"), "x\n"))).toBe("ELOOP");
  expect(lstatSync(join(d, "live.md")).isSymbolicLink()).toBe(true);
  expect(existsSync(join(o, "gone.md"))).toBe(false);
  expect(snapshot(o)).toEqual(before);
  writeNew(join(d, "new.md"), "a\n"); writeOver(join(d, "new.md"), "b\n");
  expect(readFileSync(join(d, "new.md"), "utf8")).toBe("b\n");
});
