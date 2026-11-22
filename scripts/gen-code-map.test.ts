import { test, expect } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withHistory } from "./lib/fixture-git";

const script = join(import.meta.dir, "gen-code-map.ts");
const fx = join(import.meta.dir, "fixtures/gen-code-map");
const pin = { STANDARD_GEN_COMMIT: "abc1234", STANDARD_GEN_DATE: "2026-10-06" };
const run = (dir: string, ...a: string[]) => Bun.spawnSync(["bun", "run", script, dir, ...a], { env: { ...process.env, ...pin } });
const MAP = "docs/architecture/code-map.md";

test("the fixture (workspaces, TS and Python, history) renders byte for byte to the committed code-map.md", () => {
  const d = withHistory(fx);
  try {
    rmSync(join(d, MAP), { force: true });
    expect(run(d).exitCode).toBe(0);
    expect(readFileSync(join(d, MAP), "utf8")).toBe(readFileSync(join(fx, MAP), "utf8"));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("--check passes on the generated output (header commit and date ignored) and fails on drift or when missing", () => {
  const d = withHistory(fx);
  try {
    expect(Bun.spawnSync(["bun", "run", script, d, "--check"], { env: { ...process.env, ...pin, STANDARD_GEN_COMMIT: "fffffff" } }).exitCode).toBe(0);
    writeFileSync(join(d, MAP), readFileSync(join(d, MAP), "utf8").replace("# Code map", "# Code map\n\nhand edit"));
    expect(run(d, "--check").exitCode).toBe(1);
    rmSync(join(d, MAP));
    expect(run(d, "--check").exitCode).toBe(1);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("a plain folder without git or workspaces: top-level folders, root files, no overview, no busiest list", () => {
  const d = mkdtempSync(join(tmpdir(), "cm-"));
  try {
    mkdirSync(join(d, "src"), { recursive: true });
    mkdirSync(join(d, "node_modules/x"), { recursive: true });
    writeFileSync(join(d, "src/a.js"), "export const a = 1;\nexport default function () {}\n");
    writeFileSync(join(d, "index.mjs"), "export function main() {}\n");
    writeFileSync(join(d, "node_modules/x/i.js"), "export const skipped = 1;\n");
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, MAP), "utf8");
    expect(md).toContain("## (root)");
    expect(md).toContain("## src");
    expect(md).toContain("| `src/a.js` | 2 | a, default |");
    expect(md).not.toContain("skipped");
    expect(md).not.toContain("Busiest");
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("a project with no code files exits 1; a missing root exits 2", () => {
  const d = mkdtempSync(join(tmpdir(), "cm-"));
  try {
    expect(run(d).exitCode).toBe(1);
    expect(existsSync(join(d, MAP))).toBe(false);
  } finally { rmSync(d, { recursive: true, force: true }); }
  expect(run(join(d, "nope")).exitCode).toBe(2);
});

test("--check ignores the activity section but fails on a changed structural part", () => {
  const d = withHistory(fx);
  try {
    const f = join(d, MAP), md = readFileSync(f, "utf8");
    expect(md).toContain("## Activity (informational, not checked)");
    writeFileSync(f, md.replace("(3 commits)", "(99 commits)"));
    expect(run(d, "--check").exitCode).toBe(0);
    writeFileSync(f, md.replace("render |", "renderX |"));
    expect(run(d, "--check").exitCode).toBe(1);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("--check passes on an unchanged tree a week later (the date window is not in the checked part)", () => {
  const d = withHistory(fx);
  try {
    rmSync(join(d, MAP), { force: true });
    expect(Bun.spawnSync(["bun", "run", script, d], { env: { ...process.env, ...pin, STANDARD_GEN_DATE: "2026-10-01" } }).exitCode).toBe(0);
    expect(Bun.spawnSync(["bun", "run", script, d, "--check"], { env: { ...process.env, ...pin, STANDARD_GEN_DATE: "2026-10-08" } }).exitCode).toBe(0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("a gitignored source file is not listed, and --check passes in a copy without it (a gitignored file is not read: CI sees tracked files only)", () => {
  const d = mkdtempSync(join(tmpdir(), "cm-"));
  const git = (...a: string[]) => Bun.spawnSync(["git", "-C", d, "-c", "user.name=fx", "-c", "user.email=fx@example.com", ...a], { env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } });
  try {
    mkdirSync(join(d, "src"), { recursive: true });
    writeFileSync(join(d, "src/a.ts"), "export const a = 1;\n");
    writeFileSync(join(d, "src/local.ts"), "export const secretLocal = 1;\n");
    writeFileSync(join(d, ".gitignore"), "src/local.ts\n");
    git("init", "-q"); git("add", "."); git("commit", "-q", "-m", "init");
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, MAP), "utf8");
    expect(md).toContain("`src/a.ts`");
    expect(md).not.toContain("local.ts");
    expect(md).not.toContain("secretLocal");
    // dirty checkout (file present) and clean copy (file absent) agree
    expect(run(d, "--check").exitCode).toBe(0);
    rmSync(join(d, "src/local.ts"));
    expect(run(d, "--check").exitCode).toBe(0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
