// End to end: a slice copied from the scaffolded template folder can be stamped and read (the quick start's Gates step).
import { afterAll, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const here = import.meta.dir;
const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const sh = (cwd: string, cmd: string) => {
  const r = Bun.spawnSync(["/bin/bash", "-c", cmd], { cwd, env });
  if (r.exitCode !== 0) throw new Error(`${cmd}: ${r.stderr.toString()}`);
};

test("a ledger copied from the slice template is read by the Stop hook and gate-check, and its notes pass S3", () => {
  const root = mkdtempSync(join(tmpdir(), "tpl-ledger-")); dirs.push(root);
  const d = join(root, "demo");
  const s = Bun.spawnSync(["bun", join(here, "scaffold.ts"), d, "--profile", "standard", "--name", "demo", "--ui", "no", "--db", "no", "--visibility", "private"]);
  expect(s.exitCode).toBe(0);
  sh(d, "git init -q -b main && git ls-files --others -z | xargs -0 git add -- && git commit -q -m scaffold && git checkout -q -b slice/001-demo");
  const slice = join(d, "docs/slices/001-demo");
  cpSync(join(d, "docs/slices/_template"), slice, { recursive: true });
  for (const f of readdirSync(slice)) {   // the reader fills the date placeholders when copying, as the quick start says
    const p = join(slice, f);
    writeFileSync(p, readFileSync(p, "utf8").replaceAll("YYYY-MM-DD", "2026-11-23"));
  }
  sh(d, "git add -- docs/slices/001-demo && git commit -q -m slice");

  const hook = Bun.spawnSync(["/bin/bash", join(here, "hooks/state-and-gates-guard.sh")], {
    stdin: Buffer.from(JSON.stringify({ cwd: d, stop_hook_active: false })), env });
  const said = hook.stderr.toString();
  expect(said).not.toContain("no EVIDENCE column");
  expect(said).not.toContain("no gate rows");
  expect(said).toContain("gate G1 has empty EVIDENCE");

  const gc = Bun.spawnSync(["bun", join(here, "gate-check.ts"), "docs/slices/001-demo/gates.md"], { cwd: d, env });
  expect(gc.stderr.toString()).not.toContain("cannot run");
  expect(gc.exitCode).not.toBe(5);

  const lint = Bun.spawnSync(["bun", join(d, ".mandate/mandate-check.mjs"), "."], { cwd: d, env }).stdout.toString();
  expect(lint).not.toMatch(/001-demo\/notes\.md.*S3/);
});
