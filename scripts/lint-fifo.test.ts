// The lint reads regular files only (scripts/lib/common.ts, `Project.read`; scripts/lib/placeholders.ts for a slice's
// brief): a named pipe in place of a file it reads would block the read for ever, so it is read as empty and the run
// ends. Each case puts a named pipe in place of one file of an assembled Standard project and runs the lint in a child
// process; a child still running at the deadline fails the case, and the cleanup stops that child only (its own pid,
// held from the spawn), never a process found by a name or path match. A symbolic link to a regular file is still read
// (stat follows it): the lint's output is the same as for the file itself (review round 2, F6).
import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assemble } from "./assemble";

const script = join(import.meta.dir, "mandate-check.ts");
const DEADLINE = 15_000;
const dirs: string[] = [];
const started: ReturnType<typeof Bun.spawn>[] = [];
afterAll(() => {
  for (const p of started) if (p.exitCode === null) p.kill("SIGKILL");
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

async function lintWithPipe(rel: string) {
  const d = mkdtempSync(join(tmpdir(), "lint-fifo-")); dirs.push(d);
  assemble(d, { profile: "standard" });
  mkdirSync(join(d, "docs/slices/001-first"), { recursive: true });
  writeFileSync(join(d, "docs/slices/001-first/gates.md"), "<!-- layer: knowledge · status: living · verified: 2026-11-27 -->\n# Gates\n");
  rmSync(join(d, rel), { force: true });
  const mk = Bun.spawnSync(["mkfifo", join(d, rel)]);
  if (mk.exitCode !== 0) throw new Error(`mkfifo failed: ${mk.stderr.toString()}`);
  const p = Bun.spawn(["bun", "run", script, d], { stdout: "pipe", stderr: "pipe" }); started.push(p);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<"late">((r) => { timer = setTimeout(() => r("late"), DEADLINE); });
  const how = await Promise.race([p.exited.then(() => "ended" as const), late]);
  clearTimeout(timer);
  if (how === "late") p.kill("SIGKILL");
  return { how, out: how === "ended" ? await new Response(p.stdout).text() : "" };
}

for (const rel of ["AGENTS.md", "docs/OWNER-QUEUE.md", "docs/slices/001-first/brief.md"]) {
  test(`a named pipe in place of ${rel} is not read, and the lint ends`, async () => {
    const r = await lintWithPipe(rel);
    expect(r.how).toBe("ended");
    expect(r.out).toMatch(/\d+ FAIL, \d+ WARN/);
  }, DEADLINE + 5_000);
}

test("a symbolic link to a regular file in place of AGENTS.md is read as the file itself", () => {
  const d = mkdtempSync(join(tmpdir(), "lint-fifo-")), o = mkdtempSync(join(tmpdir(), "lint-fifo-real-")); dirs.push(d, o);
  assemble(d, { profile: "standard" });
  const lint = () => Bun.spawnSync(["bun", "run", script, d], { timeout: DEADLINE }).stdout.toString();
  const plain = lint();
  renameSync(join(d, "AGENTS.md"), join(o, "AGENTS.md"));
  symlinkSync(join(o, "AGENTS.md"), join(d, "AGENTS.md"));
  expect(plain).toMatch(/\d+ FAIL, \d+ WARN/);
  expect(lint()).toBe(plain);
}, DEADLINE + 5_000);
