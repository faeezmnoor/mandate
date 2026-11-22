import { test, expect } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "gen-changelog.ts");
const fx = join(import.meta.dir, "fixtures/gen-changelog");
const run = (dir: string, ...a: string[]) => Bun.spawnSync(["bun", "run", script, dir, "--from-json", join(fx, "prs.json"), ...a]);
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "gc-")); cpSync(join(fx, "CHANGELOG.md"), join(d, "CHANGELOG.md")); return d; };
const read = (d: string) => readFileSync(join(d, "CHANGELOG.md"), "utf8");

test("appends PRs newer than the last listed one under Unreleased, oldest first, byte for byte", () => {
  const d = tmp();
  try {
    expect(run(d).exitCode).toBe(0);
    expect(read(d)).toBe(readFileSync(join(fx, "expected-CHANGELOG.md"), "utf8"));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("a second run changes nothing, and --check agrees", () => {
  const d = tmp();
  try {
    run(d);
    const once = read(d);
    expect(run(d).exitCode).toBe(0);
    expect(read(d)).toBe(once);
    expect(run(d, "--check").exitCode).toBe(0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("--check exits 1 and writes nothing when entries are missing", () => {
  const d = tmp();
  try {
    const before = read(d);
    expect(run(d, "--check").exitCode).toBe(1);
    expect(read(d)).toBe(before);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("an existing Unreleased section is extended, not duplicated", () => {
  const d = tmp();
  try {
    writeFileSync(join(d, "CHANGELOG.md"), "# Changelog\n\n## Unreleased\n- 2026-10-02 · Already listed · PR #3\n\n## 1.0.0\n- x\n");
    run(d);
    expect(read(d).match(/## Unreleased/g)?.length).toBe(1);
    expect(read(d)).toContain("- 2026-10-02 · Already listed · PR #3\n- 2026-10-03 · Fix the lint bundle · PR #4\n- 2026-10-04 · Add the roster generator · PR #5\n\n## 1.0.0");
  } finally { rmSync(d, { recursive: true, force: true }); }
});
