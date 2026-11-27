// Shared fixture suite: every committed fixture against a given mandate-check entry point (source or bundle), same expectations.
// Fixture folder `<id>` or `<id>-<case>` must FAIL rule <id> and no other rule (unless listed in `also`); `pass-*` folders must have 0 FAIL.
import { test, expect } from "bun:test";
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { RULES } from "./common";
import { withHistory } from "./fixture-git";

export const fixtures = join(import.meta.dir, "../fixtures");
// Fixtures run against a pinned plugin version so a VERSION bump does not break them; the assembled templates use the real VERSION file.
export const pinned = { MANDATE_VERSION_FILE: join(fixtures, "VERSION") };

// B5 cannot exceed 600 while every file stays inside its own budget (the maximum chain is exactly 600), so its fixture also breaks B1.
// S1-noprofile: no profile declared still checks the Minimal set, so S8 and S1 both fire.
// S3-state-verified: a STATE.md with no verified line breaks the S3 header rule and ST1, which parses that same line.
const also: Record<string, string[]> = { B5: ["B1", "B5"], "S1-noprofile": ["S1", "S8"], "S3-state-verified": ["S3", "ST1"], "K1-email": ["H4", "K1"] };
// K1-email: the address in decision-makers is also an e-mail address anywhere (H4).
// B7 is a WARN rule: its fixture must warn and exit 0.
const warnOnly = new Set(["B7"]);
// A warn fixture whose rule warned before its change too: the WARN must carry this part of the new message.
const warnMessage: Record<string, string> = { "S1-license-public-warn": "docs/README.md declares Visibility: public" };
// H9 needs the committed sample deny-list: the fixture pair runs with --deny-list; every other fixture runs without it.
const denyList = ["--deny-list", join(fixtures, "H9.deny-list.txt")];
const extraArgs = (name: string) => (name === "H9" || name === "pass-H9" ? denyList : []);
const env: Record<string, Record<string, string>> = { "S5-noversion": { MANDATE_VERSION_FILE: join(fixtures, "no-such-VERSION") } };

export function makeRun(script: string) {
  return function run(dir: string, e: Record<string, string> = pinned, extra: string[] = []) {
    const p = Bun.spawnSync(["bun", "run", script, dir, ...extra], { env: { ...process.env, ...e } });
    const out = p.stdout.toString();
    const rows = out.split("\n").filter((l) => l.startsWith("|")).slice(2).map((l) => l.split("|").map((c) => c.trim()));
    // columns: "", file, line, rule, spec, level, message
    return { code: p.exitCode, out, err: p.stderr.toString(), rows: rows.map((r) => ({ rule: r[3], level: r[5], msg: r[6] })) };
  };
}
export type RunResult = ReturnType<ReturnType<typeof makeRun>>;
export const fails = (r: RunResult) => r.rows.filter((x) => x.level === "FAIL");

export function fixtureSuite(script: string) {
  const run = makeRun(script);
  test("every rule has a fixture directory", () => {
    const names = readdirSync(fixtures);
    for (const id of Object.keys(RULES)) expect(names.some((n) => n === id || n.startsWith(id + "-")), `missing fixture for ${id}`).toBe(true);
  });

  for (const name of readdirSync(fixtures).sort()) {
    const dir = join(fixtures, name);
    if (!existsSync(join(dir, "AGENTS.md")) && !existsSync(join(dir, "README.md"))) continue; // VERSION and other loose files
    if (name.startsWith("pass-")) {
      test(`${name} passes`, () => {
        const r = run(withHistory(dir), pinned, extraArgs(name));
        expect(r.out).toContain("| file");
        expect(fails(r)).toEqual([]);
        expect(r.code).toBe(0);
      });
    } else {
      const id = name.split("-")[0];
      if (warnOnly.has(id) || name.endsWith("-warn")) {
        test(`${name} warns naming ${id} and does not fail`, () => {
          const r = run(withHistory(dir), pinned);
          expect(r.code).toBe(0);
          expect(r.rows.some((x) => x.rule === id && x.level === "WARN" && x.msg.includes(warnMessage[name] ?? ""))).toBe(true);
        });
        continue;
      }
      test(`${name} fails naming ${id} only`, () => {
        expect(id in RULES).toBe(true);
        const r = run(withHistory(dir), env[name] ?? pinned, extraArgs(name));
        expect(r.code).toBe(1);
        expect(fails(r).some((x) => x.rule === id)).toBe(true);
        expect([...new Set(r.rows.filter((x) => x.level === "FAIL").map((x) => x.rule))].sort()).toEqual(also[name] ?? [id]);
      });
    }
  }
}
