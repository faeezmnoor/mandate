// The gate-check cases as a function of the script under test, run on the source (gate-check.test.ts) and on the
// bundle the build vendors into projects as .mandate/gate-check.mjs (bundle.test.ts), as fixture-suite.ts does for the lint.
import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HEADER, STAMPED, env, fixture, makeGc, text } from "./gate-check-testkit";

export function gateCheckSuite(script: string, label = "") {
  const gc = makeGc(script);
  const test_ = (name: string, fn: () => void) => test(label + name, fn);
  // Exit codes: 0 all met and stamped; 1 a gate unmet; 2 hand-edited EVIDENCE (nothing stamped);
  // 3 a CHECK failed to run (not stamped); 4 uncommitted changes (nothing stamped); 5 cannot run.

  test_("stamps a passing gate with <commit> <ISO> exit=<code>", () => {
    const { d, ledger } = fixture(["| G1 | `echo ok` | exit 0 | |", "| G2 | `echo a \\| cat` | exit 0 | |", "| G3 | `sh -c \"echo No such file; exit 1\"` | exit 1, output contains \"No such file\" | |"]);
    const r = gc(ledger, d);
    expect(r.code).toBe(0);
    expect(text(ledger)).toMatch(/\| G1 \| `echo ok` \| exit 0 \| [0-9a-f]{7,} \d{4}-\d\d-\d\dT[\d:.]+Z exit=0 \|/);
    expect(text(ledger)).toContain("echo a \\| cat");
    expect(text(ledger)).toMatch(/\| G3 .* exit=1 \|/);
  });

  test_("re-running on a ledger it stamped itself is allowed (the ledger is not 'dirty')", () => {
    const { d, ledger } = fixture(["| G1 | `true` | exit 0 | |"]);
    expect(gc(ledger, d).code).toBe(0);
    expect(gc(ledger, d).code).toBe(0);
  });

  test_("exit 3 and no stamp when the CHECK's command does not resolve, even if EXPECT is exit 1 or 127", () => {
    for (const exp of ["exit 1", "exit 127"]) {
      const { d, ledger } = fixture([`| G1 | \`no_such_command_xyz\` | ${exp} | |`]);
      const r = gc(ledger, d);
      expect(r.code).toBe(3);
      expect(r.out).toContain("G1");
      expect(text(ledger)).not.toMatch(STAMPED);
    }
  });

  test_("exit 3 and no stamp when the first command does not resolve but the line still exits 0", () => {
    const { d, ledger } = fixture(["| G1 | `no_such_command_xyz \\|\\| true` | exit 0 | |"]);
    expect(gc(ledger, d).code).toBe(3);
    expect(text(ledger)).not.toMatch(STAMPED);
  });

  test_("exit 3 and no stamp for exit 126 or 127 even when EXPECT names that code", () => {
    for (const c of [126, 127]) {
      const { d, ledger } = fixture([`| G1 | \`exit ${c}\` | exit ${c} | |`]);
      expect(gc(ledger, d).code).toBe(3);
      expect(text(ledger)).not.toMatch(STAMPED);
    }
  });

  test_("exit 3 and no stamp when the CHECK times out", () => {
    const { d, ledger } = fixture(["| G1 | `sleep 5` | exit 0 | |"]);
    expect(gc(ledger, d, { GATE_CHECK_TIMEOUT_MS: "300" }).code).toBe(3);
    expect(text(ledger)).not.toMatch(STAMPED);
  });

  test_("exit 1 and no stamp for a gate whose exit differs from EXPECT", () => {
    const { d, ledger } = fixture(["| G1 | `exit 3` | exit 0 | |"]);
    expect(gc(ledger, d).code).toBe(1);
    expect(text(ledger)).not.toMatch(STAMPED);
  });

  test_("fails naming the cell on a hand-edited EVIDENCE", () => {
    const { d, ledger } = fixture(["| G1 | `echo ok` | exit 0 | |", "| G4 | `echo ok` | exit 0 | passed, trust me |"]);
    const r = gc(ledger, d);
    expect(r.code).toBe(2);
    expect(r.out).toContain("G4 EVIDENCE");
    expect(text(ledger)).not.toMatch(/\| G1 .*exit=0/); // nothing stamped when a hand edit exists
  });

  test_("fixture ledger: one pass, one failing CHECK, one hand edit -> exit 2, hand edit named", () => {
    const { d, ledger } = fixture(["| G1 | `true` | exit 0 | |", "| G2 | `nope_xyz` | exit 0 | |", "| G3 | `true` | exit 0 | looks fine |"]);
    const r = gc(ledger, d);
    expect(r.code).toBe(2);
    expect(r.out).toContain("G3 EVIDENCE");
  });

  test_("exit 4 and nothing stamped when the tree has uncommitted or untracked changes", () => {
    const a = fixture(["| G1 | `test -f new.txt` | exit 0 | |"]);
    writeFileSync(join(a.d, "new.txt"), "x");
    expect(gc(a.ledger, a.d).code).toBe(4);
    expect(text(a.ledger)).not.toMatch(STAMPED);
    const b = fixture(["| G1 | `true` | exit 0 | |"]);
    writeFileSync(join(b.d, "docs/other.md"), "x");
    Bun.spawnSync(["/bin/bash", "-c", "git add docs/other.md && git commit -q -m y && echo z >> docs/other.md"], { cwd: b.d, env });
    expect(gc(b.ledger, b.d).code).toBe(4);
  });

  test_("'0 failed' and 'zero failed' need a 0-fail line and reject reported failures", () => {
    for (const [out, want] of [["' 2 fail'", 1], ["' 0 fail'", 0], ["'all good'", 1]] as const) {
      for (const clause of ["0 failed", "zero failed"]) {
        const { d, ledger } = fixture([`| G1 | \`echo ${out}\` | exit 0, ${clause} | |`]);
        expect(gc(ledger, d).code).toBe(want);
      }
    }
  });

  test_("an EXPECT clause the grammar does not understand is unmet", () => {
    const { d, ledger } = fixture(["| G1 | `true` | exit 0, names the cell | |"]);
    expect(gc(ledger, d).code).toBe(1);
    expect(text(ledger)).not.toMatch(STAMPED);
  });

  test_("EVIDENCE is the column headed EVIDENCE, not the last column", () => {
    const { d, ledger } = fixture(["| G1 | `true` | exit 0 | | keep me |"], "| Gate | CHECK | EXPECT | EVIDENCE | Notes |");
    expect(gc(ledger, d).code).toBe(0);
    expect(text(ledger)).toMatch(/\| G1 \| `true` \| exit 0 \| [0-9a-f]{7,} \S+ exit=0 \| keep me \|/);
  });

  test_("exit 5 when the ledger is missing, has no gate rows or no EVIDENCE header", () => {
    const { d } = fixture(["| G1 | `true` | exit 0 | |"]);
    expect(gc(join(d, "nope.md"), d).code).toBe(5);
    expect(gc(fixture([]).ledger, d).code).toBe(5);
    const n = fixture(["| G1 | `true` | exit 0 |"], "| Gate | CHECK | EXPECT |");
    expect(gc(n.ledger, n.d).code).toBe(5);
  });

  test_("a non-zero exit EXPECT needs an output clause, so a crash cannot satisfy it (review F6)", () => {
    for (const check of ["cd /nonexistent_xyz", "bun scripts/missing.ts"]) {
      const { d, ledger } = fixture([`| G1 | \`${check}\` | exit 1 | |`]);
      expect(gc(ledger, d).code).toBe(1);
      expect(text(ledger)).not.toMatch(STAMPED);
    }
    const { d, ledger } = fixture(['| G1 | `echo BLOCKED, refused; exit 2` | exit 2, output contains "BLOCKED, refused" | |']);
    expect(gc(ledger, d).code).toBe(0);
    const w = fixture(['| G1 | `echo nope; exit 2` | exit 2, output contains "BLOCKED" | |']);
    expect(gc(w.ledger, w.d).code).toBe(1);
  });

  test_("exit 5 and nothing stamped for an empty or blank 'output contains'", () => {
    for (const needle of ['""', '"  "']) {
      const { d, ledger } = fixture(["| G1 | `true` | exit 0 | |", `| G2 | \`bun nope.ts\` | exit 1, output contains ${needle} | |`]);
      const r = gc(ledger, d);
      expect(r.code).toBe(5);
      expect(r.out).toContain("G2");
      expect(text(ledger)).not.toMatch(STAMPED);
    }
  });

  test_("'output contains' unescapes \\| like CHECK does", () => {
    const { d, ledger } = fixture(['| G1 | `echo "a\\|b"` | exit 0, output contains "a\\|b" | |']);
    expect(gc(ledger, d).code).toBe(0);
    expect(text(ledger)).toMatch(STAMPED);
  });

  test_("the header is matched case-insensitively (Evidence works)", () => {
    const { d, ledger } = fixture(["| G1 | `true` | exit 0 | |"], "| gate | Check | Expect | Evidence |");
    expect(gc(ledger, d).code).toBe(0);
    expect(text(ledger)).toMatch(STAMPED);
  });

  test_("exit 4 when the ledger itself is untracked or not yet committed", () => {
    for (const stage of [false, true]) {
      const d = mkdtempSync(join(tmpdir(), "gc-"));
      Bun.spawnSync(["/bin/bash", "-c", "git init -q -b main && git commit -q --allow-empty -m x"], { cwd: d, env });
      mkdirSync(join(d, "docs/slices/s"), { recursive: true });
      const ledger = join(d, "docs/slices/s/gates.md");
      writeFileSync(ledger, [HEADER, "| --- | --- | --- | --- |", "| G1 | `true` | exit 0 | |", ""].join("\n"));
      if (stage) Bun.spawnSync(["git", "add", "docs"], { cwd: d, env });
      const r = gc(ledger, d);
      expect(r.code).toBe(4);
      expect(text(ledger)).not.toMatch(STAMPED);
    }
  });

  test_("exit 4 when another slice's gates.md is dirty (seeded defect 5)", () => {
    const { d, ledger } = fixture(["| G1 | `true` | exit 0 | |"]);
    mkdirSync(join(d, "docs/slices/other"), { recursive: true });
    writeFileSync(join(d, "docs/slices/other/gates.md"), "x");
    Bun.spawnSync(["/bin/bash", "-c", "git add docs/slices/other && git commit -q -m o && echo y >> docs/slices/other/gates.md"], { cwd: d, env });
    expect(gc(ledger, d).code).toBe(4);
    expect(text(ledger)).not.toMatch(STAMPED);
  });

  test_("a stamped gate that now fails, or fails to run, has its stale EVIDENCE cleared (seeded defect 6)", () => {
    const old = "abc1234 2026-01-01T00:00:00.000Z exit=0";
    for (const [check, want] of [["false", 1], ["no_such_command_xyz", 3]] as const) {
      const { d, ledger } = fixture([`| G1 | \`${check}\` | exit 0 | ${old} |`]);
      expect(gc(ledger, d).code).toBe(want);
      expect(text(ledger)).not.toContain(old);
      expect(text(ledger)).not.toMatch(STAMPED);
    }
  });
}
