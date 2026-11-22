import { test, expect } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "gen-roster.ts");
const fx = join(import.meta.dir, "fixtures/gen-roster");
const run = (dir: string, ...a: string[]) =>
  Bun.spawnSync(["bun", "run", script, dir, ...a], { env: { ...process.env, MANDATE_PLUGIN: join(fx, "plugin") } });

test("lists shared and project agents with model, tier and kind, byte for byte", () => {
  const d = mkdtempSync(join(tmpdir(), "gr-"));
  try {
    cpSync(join(fx, "project"), d, { recursive: true });
    expect(run(d).exitCode).toBe(0);
    expect(readFileSync(join(d, "docs/README.md"), "utf8")).toBe(readFileSync(join(fx, "expected-README.md"), "utf8"));
    expect(run(d, "--check").exitCode).toBe(0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("--check exits 1 on a stale block", () => {
  expect(run(join(fx, "project"), "--check").exitCode).toBe(1);
});

test("a project that is itself the plugin lists its own agents/ as shared", () => {
  const d = mkdtempSync(join(tmpdir(), "gr-"));
  try {
    cpSync(join(fx, "project"), d, { recursive: true });
    cpSync(join(fx, "plugin/agents"), join(d, "agents"), { recursive: true });
    Bun.spawnSync(["mkdir", "-p", join(d, ".claude-plugin")]);
    Bun.write(join(d, ".claude-plugin/plugin.json"), "{}");
    const { MANDATE_PLUGIN: _unset, ...env } = process.env;
    const p = Bun.spawnSync(["bun", "run", script, d], { env });
    expect(p.exitCode).toBe(0);
    expect(readFileSync(join(d, "docs/README.md"), "utf8")).toContain("| reviewer | opus | A | shared |");
  } finally { rmSync(d, { recursive: true, force: true }); }
});
