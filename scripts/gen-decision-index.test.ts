import { test, expect } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "gen-decision-index.ts");
const fx = join(import.meta.dir, "fixtures/gen-decision-index");
const run = (dir: string, ...a: string[]) => Bun.spawnSync(["bun", "run", script, dir, ...a]);
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "gdi-")); cpSync(fx, d, { recursive: true }); return d; };

test("writes the table newest first, byte for byte, and is idempotent", () => {
  const d = tmp();
  try {
    expect(run(d).exitCode).toBe(0);
    expect(readFileSync(join(d, "docs/README.md"), "utf8")).toBe(readFileSync(join(fx, "expected-README.md"), "utf8"));
    expect(run(d, "--check").exitCode).toBe(0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("--check exits 1 when the committed block is stale", () => {
  const d = tmp();
  try {
    const r = run(d, "--check");
    expect(r.exitCode).toBe(1);
    expect(r.stderr.toString()).toContain("out of date");
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("a README without the marker exits 2; a missing root exits 2", () => {
  const d = tmp();
  try {
    writeFileSync(join(d, "docs/README.md"), "# nothing\n");
    expect(run(d).exitCode).toBe(2);
    expect(run(join(d, "nope")).exitCode).toBe(2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
