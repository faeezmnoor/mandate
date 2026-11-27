// version-notice.sh (SessionStart): one line on stdout, only when the project's .mandate/VERSION is older than the
// plugin's VERSION, compared as numbers part by part; silent in every other case; always exit 0. The hook script runs
// directly with a made-up plugin folder and project folder, never through Claude Code.
import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "version-notice.sh");
const root = mkdtempSync(join(tmpdir(), "version-notice-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
let k = 0;
/** A plugin folder holding VERSION, and a project folder holding .mandate/VERSION (each skipped when null). */
function setup(plugin: string | null, project: string | null, mandate = true) {
  const d = join(root, `case${++k}`), pl = join(d, "plugin"), pr = join(d, "project");
  mkdirSync(pl, { recursive: true });
  mkdirSync(join(pr, mandate ? ".mandate" : "src"), { recursive: true });
  if (plugin !== null) writeFileSync(join(pl, "VERSION"), plugin);
  if (project !== null) writeFileSync(join(pr, ".mandate/VERSION"), project);
  return { pl, pr };
}
const outputs: string[] = [];
function run(env: Record<string, string | undefined>, cwd = root, path = process.env.PATH) {
  const e: Record<string, string> = { PATH: path ?? "", HOME: root };
  for (const [key, v] of Object.entries(env)) if (v !== undefined) e[key] = v;
  const p = Bun.spawnSync(["/bin/bash", script], { env: e, cwd, stdin: new TextEncoder().encode('{"hook_event_name":"SessionStart"}') });
  expect(p.exitCode).toBe(0);
  const out = p.stdout.toString();
  outputs.push(out);
  return out;
}
/** The script under a time limit in milliseconds, well inside hooks.json's 5 s: whether it finished, and how fast. */
function timed(env: Record<string, string>, limit = 2000) {
  const t = Date.now();
  const p = Bun.spawnSync(["/bin/bash", script], { env: { PATH: process.env.PATH ?? "", ...env }, cwd: root, timeout: limit, killSignal: "SIGKILL" });
  const late = p.exitedDueToTimeout === true;
  if (late) Bun.spawnSync(["pkill", "-9", "-f", script]); // the timeout kills the script, not the subshell still reading
  return { ms: Date.now() - t, code: p.exitCode, late, out: p.stdout.toString() };
}
const both = (s: { pl: string; pr: string }) => ({ CLAUDE_PLUGIN_ROOT: s.pl, CLAUDE_PROJECT_DIR: s.pr });
const line = (v: string, p: string) => `Mandate: this project's .mandate/ copies are version ${v}, older than the plugin's ${p}. Tell the user that the project can be upgraded: CHANGELOG.md in the plugin's folder says what changed, and the upgrade copies the four files of the plugin's dist/ into .mandate/ together.\n`;

test("1 project 0.9.0, plugin 0.10.0: the line with both numbers (numbers, not text)", () => {
  expect(run(both(setup("0.10.0\n", "0.9.0\n")))).toBe(line("0.9.0", "0.10.0"));
});
test("2 equal versions: nothing", () => expect(run(both(setup("0.10.0\n", "0.10.0\n")))).toBe(""));
test("3 project 0.10.0, plugin 0.9.0 (the project is newer): nothing", () => expect(run(both(setup("0.9.0\n", "0.10.0\n")))).toBe(""));
test("4 a VERSION of 0.8.0 then a second line: the line with 0.8.0 and nothing of the second line", () => {
  const out = run(both(setup("0.9.0\n", "0.8.0\n$(echo injected) and other text 0.7.0\n")));
  expect(out).toBe(line("0.8.0", "0.9.0"));
  expect(out).not.toContain("other text");
});
test("5 a project VERSION that is not x.y.z: nothing", () => {
  for (const v of ["v0.8\n", "0.8.0-beta\n", '{"a":1}\n', " 0.8.0\n", "0.8\n", "1234567890.0.0\n"]) expect(run(both(setup("0.9.0\n", v)))).toBe("");
});
test("6 .mandate/ without VERSION: nothing", () => expect(run(both(setup("0.9.0\n", null)))).toBe(""));
test("7 no .mandate/ (Mandate's own repository): nothing", () => expect(run(both(setup("0.9.0\n", null, false)))).toBe(""));
test("8 .mandate/VERSION is a folder: nothing", () => {
  const s = setup("0.9.0\n", null);
  mkdirSync(join(s.pr, ".mandate/VERSION"));
  expect(run(both(s))).toBe("");
});
test("9 CLAUDE_PLUGIN_ROOT unset: nothing", () => {
  const s = setup("0.9.0\n", "0.8.0\n");
  expect(run({ CLAUDE_PROJECT_DIR: s.pr })).toBe("");
});
test("10 CLAUDE_PROJECT_DIR unset: the working folder is the project", () => {
  const s = setup("0.9.0\n", "0.8.0\n");
  expect(run({ CLAUDE_PLUGIN_ROOT: s.pl }, s.pr)).toBe(line("0.8.0", "0.9.0"));
});
test("11 the plugin's VERSION malformed or missing: nothing", () => {
  expect(run(both(setup("0.9\n", "0.8.0\n")))).toBe("");
  expect(run(both(setup(null, "0.8.0\n")))).toBe("");
});
test("12 no jq, nothing on PATH: case 1's output", () => {
  const empty = join(root, "empty-path");
  mkdirSync(empty, { recursive: true });
  expect(run(both(setup("0.10.0\n", "0.9.0\n")), root, empty)).toBe(line("0.9.0", "0.10.0"));
  expect(run(both(setup("0.10.0\r\n", "0.9.0\r\n")), root, empty)).toBe(line("0.9.0", "0.10.0")); // a Windows line end
});
test("13 every output is empty or one line, and none starts with {", () => {
  expect(outputs.length).toBeGreaterThan(10);
  for (const o of outputs) {
    expect(o.startsWith("{")).toBe(false);
    expect(o === "" || (o.endsWith("\n") && o.split("\n").length === 2)).toBe(true);
  }
});
test("14 hooks.json runs version-notice.sh on SessionStart at startup, timeout 5", () => {
  const h = JSON.parse(readFileSync(join(import.meta.dir, "../../hooks/hooks.json"), "utf8"));
  const [entry] = h.hooks.SessionStart;
  expect(entry.matcher).toBe("startup");
  expect(entry.hooks).toEqual([{ type: "command", command: 'bash "${CLAUDE_PLUGIN_ROOT}/scripts/hooks/version-notice.sh"', timeout: 5 }]);
});
test("15 a 20-digit part, past bash's arithmetic, against a plugin of 0.9.0: nothing", () => {
  expect(run(both(setup("0.9.0\n", "12345678901234567890.0.0\n")))).toBe("");
});
test("16 .mandate/VERSION is a FIFO with no writer: nothing, at once (reading it would wait for the timeout)", () => {
  const s = setup("0.9.0\n", null);
  expect(Bun.spawnSync(["mkfifo", join(s.pr, ".mandate/VERSION")]).exitCode).toBe(0);
  expect(timed(both(s))).toMatchObject({ late: false, code: 0, out: "" });
});
test("17 a 20 MB one-line VERSION, the project's and then the plugin's: nothing, in under a second", () => {
  const big = "0.8.0" + "7".repeat(20_000_000) + "\n";
  for (const s of [setup("0.9.0\n", big), setup(big, "0.8.0\n")]) {
    const r = timed(both(s));
    expect(r).toMatchObject({ late: false, code: 0, out: "" });
    expect(r.ms).toBeLessThan(1000);
  }
});
