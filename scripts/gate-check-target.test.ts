// gate-check --target: the ledger in one repository, the CHECKs run in another.
import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { HEADER, STAMPED, env, fixture, gc, script, text } from "./lib/gate-check-testkit";


// --target <repo>: CHECKs run in the target, the stamp carries the target's commit and `target=<folder>`.
// The ledger declares its target once, `Target: <path relative to the ledger's repository root>`; `line` overrides it (null: none).
function twoRepos(rows: string[], line?: (t: string) => string | null, sub = "") {
  const { d, ledger } = fixture(rows);
  const t = join(mkdtempSync(join(tmpdir(), "gct-")), sub);
  mkdirSync(t, { recursive: true });
  Bun.spawnSync(["/bin/bash", "-c", "git init -q -b main && echo hi > marker.txt && git add marker.txt && git commit -q -m t"], { cwd: t, env });
  const head = Bun.spawnSync(["git", "rev-parse", "--short", "HEAD"], { cwd: t }).stdout.toString().trim();
  const decl = line ? line(t) : `Target: ${relative(d, t)}`;
  if (decl !== null) {
    writeFileSync(ledger, text(ledger).replace("# s\n", `# s\n${decl}\n\n`));
    Bun.spawnSync(["/bin/bash", "-c", "git commit -q -am target"], { cwd: d, env });
  }
  return { d, ledger, t, head };
}
const gct = (ledger: string, cwd: string, target: string) => {
  const r = Bun.spawnSync(["bun", script, ledger, "--target", target], { cwd, env });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};

test("--target with a matching Target: line runs CHECKs in the target and stamps its commit and folder name", () => {
  const { d, ledger, t, head } = twoRepos(["| G1 | `test -f marker.txt` | exit 0 | |"]);
  const r = gct(ledger, d, t);
  expect(r.code).toBe(0);
  const base = t.split("/").pop();
  expect(text(ledger)).toContain(`| ${head} `);
  expect(text(ledger)).toMatch(new RegExp(`exit=0 target=${base} \\|`));
});
test("--target needs the target tree clean (exit 4); the ledger's own repository may carry the stamped ledger", () => {
  const { d, ledger, t } = twoRepos(["| G1 | `true` | exit 0 | |"]);
  writeFileSync(join(t, "dirty.txt"), "x");
  const r = gct(ledger, d, t);
  expect(r.code).toBe(4);
  expect(r.out).toContain("target");
  expect(text(ledger)).not.toMatch(STAMPED);
});
test("--target refuses a ledger that is not committed (exit 4) and a missing target (exit 5)", () => {
  const { d, ledger, t } = twoRepos(["| G1 | `true` | exit 0 | |"]);
  expect(gct(ledger, d, join(t, "nope")).code).toBe(5);
  writeFileSync(join(d, "docs/slices/s/new.md"), "x");
  const fresh = join(d, "docs/slices/s/new.md");
  expect(gct(fresh, d, t).code).toBe(5); // not a ledger at all
  Bun.spawnSync(["/bin/bash", "-c", "echo '| Gate | CHECK | EXPECT | EVIDENCE |\n| - | - | - | - |\n| G1 | `true` | exit 0 | |' > docs/slices/s/u.md"], { cwd: d, env });
  expect(gct(join(d, "docs/slices/s/u.md"), d, t).code).toBe(4);
});
test("both stamp forms are accepted as already-stamped; a hand-written one is still refused (exit 2)", () => {
  const old = "abc1234 2026-01-01T00:00:00.000Z exit=0";
  const tgt = "abc1234 2026-01-01T00:00:00.000Z exit=0 target=mandate";
  for (const ev of [old, tgt]) {
    const { d, ledger } = fixture([`| G1 | \`true\` | exit 0 | ${ev} |`]);
    expect(gc(ledger, d).code).toBe(0);
  }
  for (const ev of ["done", "abc1234 2026-01-01T00:00:00.000Z exit=0 target=", "abc1234 2026-01-01T00:00:00.000Z exit=0 target=a/b"]) {
    const { d, ledger } = fixture([`| G1 | \`true\` | exit 0 | ${ev} |`]);
    expect(gc(ledger, d).code).toBe(2);
  }
});
test("--target refuses (exit 5, nothing stamped) without a Target: line, with one naming another directory, or a target below a repository's top level", () => {
  for (const [line, sub, why] of [[() => null, "", "Target:"], [() => "Target: ../elsewhere", "", "Target:"]] as [(t: string) => string | null, string, string][]) {
    const { d, ledger, t } = twoRepos(["| G1 | `true` | exit 0 | |"], line, sub);
    const r = gct(ledger, d, t);
    expect(r.code).toBe(5);
    expect(r.out).toContain(why);
    expect(text(ledger)).not.toMatch(STAMPED);
  }
  const { d, ledger, t } = twoRepos(["| G1 | `true` | exit 0 | |"]);
  mkdirSync(join(t, "inner"));
  writeFileSync(ledger, text(ledger).replace(/^Target: (.*)$/m, "Target: $1/inner"));
  Bun.spawnSync(["/bin/bash", "-c", "git commit -q -am inner"], { cwd: d, env });
  const r = gct(ledger, d, join(t, "inner"));
  expect(r.code).toBe(5);
  expect(r.out).toContain("top level");
});
test("--target refuses (exit 5) a repository whose folder name a stamp cannot hold", () => {
  const { d, ledger, t } = twoRepos(["| G1 | `true` | exit 0 | |"], undefined, "has space");
  const r = gct(ledger, d, t);
  expect(r.code).toBe(5);
  expect(r.out).toContain("folder name");
  expect(text(ledger)).not.toMatch(STAMPED);
});
test("--target refuses (exit 5, nothing stamped) a Target: line holding an absolute path", () => {
  const { d, ledger, t } = twoRepos(["| G1 | `true` | exit 0 | |"], (t) => `Target: ${t}`);
  const r = gct(ledger, d, t);
  expect(r.code).toBe(5);
  expect(r.out).toContain("relative to the root");
  expect(text(ledger)).not.toMatch(STAMPED);
});
test("--target refuses (exit 5) a Target: line after the table, and one naming a second existing repository", () => {
  const a = twoRepos(["| G1 | `true` | exit 0 | |"], () => null);
  writeFileSync(a.ledger, text(a.ledger) + `\nTarget: ${relative(a.d, a.t)}\n`);
  Bun.spawnSync(["/bin/bash", "-c", "git commit -q -am after"], { cwd: a.d, env });
  const ra = gct(a.ledger, a.d, a.t);
  expect(ra.code).toBe(5);
  expect(ra.out).toContain("before the table");
  const other = mkdtempSync(join(tmpdir(), "gct-other-"));
  Bun.spawnSync(["/bin/bash", "-c", "git init -q -b main && git commit -q --allow-empty -m o"], { cwd: other, env });
  const b = twoRepos(["| G1 | `true` | exit 0 | |"], () => null);
  writeFileSync(b.ledger, text(b.ledger).replace("# s\n", `# s\nTarget: ${relative(b.d, other)}\n\n`));
  Bun.spawnSync(["/bin/bash", "-c", "git commit -q -am other"], { cwd: b.d, env });
  const rb = gct(b.ledger, b.d, b.t);
  expect(rb.code).toBe(5);
  expect(rb.out).toContain("is not the --target directory");
  for (const l of [a.ledger, b.ledger]) expect(text(l)).not.toMatch(STAMPED);
});
