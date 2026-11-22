// Shared helpers for the hook tests.
import { mkdtempSync, mkdirSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const dir = import.meta.dir;
export const gitEnv = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };

export function run(script: string, payload: unknown, env: Record<string, string> = {}) {
  const r = Bun.spawnSync(["/bin/bash", join(dir, script)], {
    stdin: Buffer.from(typeof payload === "string" ? payload : JSON.stringify(payload)),
    env: { ...process.env, ...env },
  });
  return { code: r.exitCode, err: r.stderr.toString() };
}

export const bash = (command: unknown) => ({ tool_name: "Bash", tool_input: { command } });

// A PATH directory holding only the named tools (symlinked from the real PATH).
export function pathWith(...tools: string[]): string {
  const d = mkdtempSync(join(tmpdir(), "bin-"));
  for (const t of tools) {
    const real = Bun.which(t);
    if (!real) throw new Error(`test needs ${t} on PATH`);
    symlinkSync(real, join(d, t));
  }
  return d;
}

export function sh(cwd: string, cmd: string) {
  const r = Bun.spawnSync(["/bin/bash", "-c", cmd], { cwd, env: { ...process.env, ...gitEnv } });
  if (r.exitCode !== 0) throw new Error(`${cmd}: ${r.stderr.toString()}`);
  return r.stdout.toString().trim();
}

export const tmp = (prefix: string) => mkdtempSync(join(tmpdir(), prefix));
export { mkdirSync, join };
