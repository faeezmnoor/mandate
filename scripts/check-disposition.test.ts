// check-disposition against the fixtures/disposition project: one plan passes, one carries each failure the script must name.
import { test, expect } from "bun:test";
import { join } from "node:path";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const dir = join(import.meta.dir, "fixtures/disposition");
const run = (plan: string) => {
  const p = Bun.spawnSync(["bun", "run", join(import.meta.dir, "check-disposition.ts"), join(dir, "project"), join(dir, plan)]);
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
};

test("a plan whose destinations, archive files, index rows and moved sources all check out passes", () => {
  const r = run("plan-pass.md");
  expect(r.out).toContain("| file");
  expect(r.code).toBe(0);
});

test("a plan with one of each failure fails naming each", () => {
  const r = run("plan-fail.md");
  expect(r.code).toBe(1);
  expect(r.out).toContain('destination "docs/architecture/missing.md" is missing');
  expect(r.out).toContain('docs/b.md: retire row has no archive file at "docs/_archive/2026-10/b.md"');
  expect(r.out).toContain("docs/b.md: retire row has no row in docs/_archive/index.md");
  expect(r.out).toContain("docs/c.md: archive row has no row in docs/_archive/index.md");
  expect(r.out).toContain("docs/still-here.md: move row, but the source still exists");
  expect(r.out.match(/\| FAIL \|/g)?.length).toBe(5);
});

test("a plan with no Disposition table, or a missing argument, exits 2", () => {
  expect(run("plan-notable.md").code).toBe(2);
  expect(Bun.spawnSync(["bun", "run", join(import.meta.dir, "check-disposition.ts")]).exitCode).toBe(2);
});

// Presence is lstat, so a tracked symlink with an absent target is present.
const symlinkRun = (withLink: boolean) => {
  const root = mkdtempSync(join(tmpdir(), "disp-symlink-"));
  try {
    mkdirSync(join(root, "docs"), { recursive: true });
    if (withLink) symlinkSync("/nonexistent/target", join(root, "scratchpad"));
    writeFileSync(join(root, "docs/plan.md"), "## Disposition\n| Source | Destination | Action |\n| --- | --- | --- |\n| scratchpad | scratchpad | keep |\n");
    const p = Bun.spawnSync(["bun", "run", join(import.meta.dir, "check-disposition.ts"), root, "docs/plan.md"]);
    return { code: p.exitCode, out: p.stdout.toString() };
  } finally { rmSync(root, { recursive: true, force: true }); }
};

test("a keep row naming a dangling symlink passes with a symlink-target note", () => {
  const r = symlinkRun(true);
  expect(r.code).toBe(0);
  expect(r.out).toContain("symlink target absent");
  expect(r.out).toContain("0 FAIL");
});

test("the same plan with the symlink deleted fails as missing", () => {
  const r = symlinkRun(false);
  expect(r.code).toBe(1);
  expect(r.out).toContain('destination "scratchpad" is missing');
  expect(r.out).not.toContain("symlink target absent");
});
