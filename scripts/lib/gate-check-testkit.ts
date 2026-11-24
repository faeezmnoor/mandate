// Shared by gate-check-suite.ts and gate-check-target.test.ts: a committed one-ledger repository and the runner.
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const script = join(import.meta.dir, "../gate-check.ts");
export const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
export const HEADER = "| Gate | CHECK | EXPECT | EVIDENCE |";
export const STAMPED = /exit=\d/;

export function fixture(rows: string[], header = HEADER) {
  const d = mkdtempSync(join(tmpdir(), "gc-"));
  mkdirSync(join(d, "docs/slices/s"), { recursive: true });
  const ledger = join(d, "docs/slices/s/gates.md");
  const sep = header.replace(/[^|]+/g, " --- ");
  writeFileSync(ledger, ["# s", header, sep, ...rows, ""].join("\n"));
  Bun.spawnSync(["/bin/bash", "-c", "git init -q -b main && git add docs && git commit -q -m x"], { cwd: d, env });
  return { d, ledger };
}
/** The runner for one gate-check entry point: the source by default, or a built bundle. */
export const makeGc = (path = script) => (ledger: string, cwd: string, extra: Record<string, string> = {}) => {
  const r = Bun.spawnSync(["bun", path, ledger], { cwd, env: { ...env, ...extra } });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
export const gc = makeGc();
export const text = (ledger: string) => readFileSync(ledger, "utf8");
