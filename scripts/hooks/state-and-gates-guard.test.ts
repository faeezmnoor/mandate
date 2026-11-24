// state-and-gates-guard.sh (Stop): every gate stamped by gate-check, a ledger that exists and has rows,
// no detached HEAD carrying slice work. STATE.md is not asked for: it is written at the CLOSE after the merge.
import { describe, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run, sh, tmp } from "./testkit";

// "SHA" is replaced by the base commit, so a stamp names a real ancestor of HEAD.
const stamp = "SHA 2026-10-06T00:00:00.000Z exit=0";
const ledger = (ev: string) =>
  `| Gate | CHECK | EXPECT | EVIDENCE |\n| --- | --- | --- | --- |\n| G1 | \`true\` | exit 0 | ${ev} |\n| G2 | \`a \\| b\` | exit 0 | ${stamp} |\n`;

// gates: ledger text, or null for no gates.md. state: commit a STATE.md change on the branch.
// A side branch holds a commit that is not an ancestor of the slice branch ("SIDE" in gates).
function repo(branch: string, gates: string | null, state = true, dflt = "main") {
  const d = tmp("sg-");
  sh(d, `git init -q -b ${dflt} && echo a > STATE.md && git add STATE.md && git commit -q -m base`);
  const base = sh(d, "git rev-parse --short HEAD");
  const side = sh(d, `git checkout -q -b side && git commit -q --allow-empty -m side && git rev-parse --short HEAD && git checkout -q ${dflt}`);
  sh(d, `git checkout -q -b ${branch}`);
  if (gates !== null) {
    mkdirSync(join(d, "docs/slices/s1"), { recursive: true });
    writeFileSync(join(d, "docs/slices/s1/gates.md"), gates.replaceAll("SHA", base).replaceAll("SIDE", side));
  }
  if (state) writeFileSync(join(d, "STATE.md"), "b\n");
  sh(d, "git add STATE.md && { [ ! -d docs ] || git add docs; } && git commit -q --allow-empty -m work");
  return d;
}
const stop = (cwd: string, active = false) =>
  run("state-and-gates-guard.sh", { hook_event_name: "Stop", cwd, stop_hook_active: active });

describe("state-and-gates-guard", () => {
  test("passes off a slice branch", () => expect(stop(repo("feature/x", null, false)).code).toBe(0));
  test("passes when all gates are stamped and STATE.md is untouched (written at the CLOSE after the merge)", () => {
    const r = stop(repo("slice/s1", ledger(stamp), false));
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("a STATE.md change on the slice branch is neither required nor refused", () => {
    const r = stop(repo("slice/s1", ledger(stamp)));
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("refuses and lists an empty EVIDENCE column", () => {
    const r = stop(repo("slice/s1", ledger("")));
    expect(r.code).toBe(2);
    expect(r.err).toContain("G1");
    expect(r.err).not.toContain("G2");
  });
  for (const ev of ["passed, trust me", "abc1234", "abc1234 yesterday exit=0", "ABC1234 2026-10-06T00:00:00Z exit=0", "abc1234 2026-10-06T00:00:00Z exit=ok"]) {
    test(`refuses a hand-written EVIDENCE: ${ev}`, () => {
      const r = stop(repo("slice/s1", ledger(ev)));
      expect(r.code).toBe(2);
      expect(r.err).toContain("G1");
    });
  }
  for (const [name, ev, why] of [["a stamp-shaped string naming no commit", "0000000 2099-01-01Tx exit=0", "G1 stamp names no commit"],
    ["a stamp naming a commit that is not an ancestor of HEAD", "SIDE 2026-10-06T00:00:00.000Z exit=0", "is not an ancestor of HEAD"]]) {
    test(`refuses ${name}`, () => {
      const r = stop(repo("slice/s1", ledger(ev)));
      expect(r.code).toBe(2);
      expect(r.err).toContain(why);
      expect(r.err).not.toContain("G2");
    });
  }
  // A target= stamp gets the same two checks, made in the repository the ledger's `Target:` line names.
  function withTarget(opts: { line?: string | null; after?: boolean; ev?: (t: { head: string; side: string; name: string }) => string } = {}) {
    const t = tmp("sgt-");
    sh(t, "git init -q -b main && git commit -q --allow-empty -m t0 && git checkout -q -b side && git commit -q --allow-empty -m s && git checkout -q main && git commit -q --allow-empty -m t1");
    const info = { head: sh(t, "git rev-parse --short HEAD"), side: sh(t, "git rev-parse --short side"), name: t.split("/").pop() as string };
    const line = opts.line === undefined ? `Target: ../${info.name}` : opts.line;
    const ev = (opts.ev ?? ((x) => `${x.head} 2026-10-06T00:00:00.000Z exit=0 target=${x.name}`))(info);
    const before = line !== null && !opts.after ? line + "\n" : "", after = line !== null && opts.after ? `\n${line}\n` : "";
    const g = `# s1\n${before}\n| Gate | CHECK | EXPECT | EVIDENCE |\n| --- | --- | --- | --- |\n| G1 | \`true\` | exit 0 | ${stamp} |\n| G2 | \`true\` | exit 0 | ${ev} |\n${after}`;
    return repo("slice/s1", g);
  }
  test("accepts both stamp forms: the old one and a target= stamp naming the Target: repository's commit", () => {
    const r = stop(withTarget());
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  for (const [name, opts, why] of [
    ["no Target: line", { line: null }, "no Target: line"],
    ["a Target: line after the table (only the lines before it count)", { after: true }, "no Target: line"],
    ["a Target: path that is not a git repository", { line: "Target: ../no-such-repo-025" }, "not a git repository"],
    ["a Target: path inside a repository that is not its top level", { line: "Target: docs" }, "not a git repository"],
    ["a folder name that differs from the Target: repository's", { ev: (x: { head: string }) => `${x.head} 2026-10-06T00:00:00.000Z exit=0 target=other` }, "folder name"],
    ["a made-up commit", { ev: (x: { name: string }) => `abcdef1 2026-10-06T00:00:00.000Z exit=0 target=${x.name}` }, "names no commit"],
    ["a commit that is not an ancestor of the target's HEAD", { ev: (x: { side: string; name: string }) => `${x.side} 2026-10-06T00:00:00.000Z exit=0 target=${x.name}` }, "not an ancestor"],
  ] as [string, Parameters<typeof withTarget>[0], string][]) {
    test(`refuses a target= stamp with ${name}; a repeat stop is allowed with one warning`, () => {
      const d = withTarget(opts);
      const r = stop(d);
      expect(r.code).toBe(2);
      expect(r.err).toContain(`gate G2 `);
      expect(r.err).toContain(why);
      expect(r.err).not.toContain("gate G1 ");
      const again = stop(d, true);
      expect(again.code).toBe(0);
      expect(again.err).toContain("WARN [state-and-gates-guard]");
    });
  }
  for (const ev of ["SHA 2026-10-06T00:00:00.000Z exit=0 target=", "SHA 2026-10-06T00:00:00.000Z exit=0 target=a b", "SHA 2026-10-06T00:00:00.000Z exit=0 target=x/y", "SHA 2026-10-06T00:00:00.000Z exit=0 other=x"]) {
    test(`still refuses a hand-written EVIDENCE: ${ev}`, () => {
      const r = stop(repo("slice/s1", ledger(ev)));
      expect(r.code).toBe(2);
      expect(r.err).toContain("G1");
    });
  }
  test("finds the EVIDENCE header case-insensitively, as gate-check does", () => {
    const g = `| gate | Check | Expect | Evidence |\n| --- | --- | --- | --- |\n| G1 | \`true\` | exit 0 | ${stamp} |\n`;
    const r = stop(repo("slice/s1", g));
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("refuses when gates.md is missing, and never asks for STATE.md", () => {
    const r = stop(repo("slice/s1", null, false));
    expect(r.code).toBe(2);
    expect(r.err).toContain("gates.md");
    expect(r.err).not.toContain("STATE.md");
  });
  test("refuses when gates.md is missing even with STATE.md committed", () => {
    const r = stop(repo("slice/s1", null));
    expect(r.code).toBe(2);
    expect(r.err).toContain("missing docs/slices/s1/gates.md");
  });
  test("refuses a ledger with zero gate rows", () => {
    const r = stop(repo("slice/s1", "| Gate | CHECK | EXPECT | EVIDENCE |\n| --- | --- | --- | --- |\n"));
    expect(r.code).toBe(2);
    expect(r.err).toContain("no gate rows");
  });
  test("reads EVIDENCE by its header, not as the last column", () => {
    const g = `| Gate | CHECK | EXPECT | EVIDENCE | Notes |\n| --- | --- | --- | --- | --- |\n| G1 | \`true\` | exit 0 | | ${stamp} |\n`;
    const r = stop(repo("slice/s1", g));
    expect(r.code).toBe(2);
    expect(r.err).toContain("G1");
  });
  test("refuses a ledger without an EVIDENCE column", () => {
    expect(stop(repo("slice/s1", `| Gate | CHECK | EXPECT |\n| --- | --- | --- |\n| G1 | \`true\` | exit 0 |\n`)).code).toBe(2);
  });
  test("refuses a detached HEAD carrying commits not on main", () => {
    const d = repo("slice/s1", ledger(stamp));
    sh(d, "git checkout -q --detach");
    const r = stop(d);
    expect(r.code).toBe(2);
    expect(r.err).toContain("detached");
  });
  test("passes a detached HEAD sitting on main", () => {
    const d = repo("slice/s1", ledger(stamp));
    sh(d, "git checkout -q --detach main");
    expect(stop(d).code).toBe(0);
  });
  // A18: a repository whose default branch is not main (the remote HEAD names it).
  const trunk = (gates: string) => {
    const d = repo("slice/s1", gates, false, "trunk");
    sh(d, "git update-ref refs/remotes/origin/trunk trunk && git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/trunk && git branch -q -D trunk");
    return d;
  };
  test("default branch from origin/HEAD (trunk, no main): allows with gates met", () => {
    const r = stop(trunk(ledger(stamp)));
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("default branch from origin/HEAD (trunk, no main): still refuses an unmet gate, without a default-branch error", () => {
    const r = stop(trunk(ledger("")));
    expect(r.code).toBe(2);
    expect(r.err).toContain("G1");
    expect(r.err).not.toContain("no default branch");
  });
  test("origin/HEAD naming a missing branch falls back to main", () => {
    const d = repo("slice/s1", ledger(stamp), false);
    sh(d, "git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/gone");
    const r = stop(d);
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("no default branch at all: refuses, and a repeat stop is allowed with a warning instead of looping", () => {
    const d = repo("slice/s1", ledger(stamp), true, "trunk");
    sh(d, "git branch -q -D trunk side");
    const r = stop(d);
    expect(r.code).toBe(2);
    expect(r.err).toContain("no default branch");
    const again = stop(d, true);
    expect(again.code).toBe(0);
    expect(again.err).toContain("WARN [state-and-gates-guard]");
  });
  test("stop_hook_active: allows with one warning line instead of looping", () => {
    const r = stop(repo("slice/s1", ledger("")), true);
    expect(r.code).toBe(0);
    expect(r.err.trim().split("\n")).toHaveLength(1);
    expect(r.err).toContain("WARN [state-and-gates-guard]");
  });
  // A repeat stop is let through before any other check, so nothing the hook cannot read can hold the session.
  test("stop_hook_active: a working folder that cannot be entered does not hold a repeat stop", () => {
    const f = join(tmp("sg-"), "file");
    writeFileSync(f, "x\n");
    expect(stop(f).code).toBe(2);
    const r = stop(f, true);
    expect(r.code).toBe(0);
    expect(r.err.trim().split("\n")).toHaveLength(1);
  });
  test("a working folder that does not exist: allowed, with one line saying there was nothing to check", () => {
    const gone = join(tmp("sg-"), "removed");
    for (const active of [false, true]) {
      const r = stop(gone, active);
      expect(r.code).toBe(0);
      expect(r.err.trim().split("\n")).toHaveLength(1);
    }
    expect(stop(gone).err).toContain("nothing to check");
  });
  // close/* branch: STATE.md must have a committed change since the merge-base; no gates.md is needed.
  test("close/*: refuses when STATE.md has no committed change", () => {
    const r = stop(repo("close/s1", null, false));
    expect(r.code).toBe(2);
    expect(r.err).toContain("STATE.md");
    expect(r.err).not.toContain("gates.md");
  });
  test("close/*: allows a committed STATE.md change, with no gates.md", () => {
    const r = stop(repo("close/s1", null, true));
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
  test("close/*: an uncommitted STATE.md edit alone is still refused", () => {
    const d = repo("close/s1", null, false);
    writeFileSync(join(d, "STATE.md"), "dirty\n");
    const r = stop(d);
    expect(r.code).toBe(2);
    expect(r.err).toContain("STATE.md");
  });
  test("close/*: a STATE.md change on main after the branch point does not count", () => {
    const d = repo("close/s1", null, false);
    sh(d, "git checkout -q main && echo later >> STATE.md && git commit -q -am later && git checkout -q close/s1");
    const r = stop(d);
    expect(r.code).toBe(2);
    expect(r.err).toContain("STATE.md");
  });
  test("close/*: a repeat stop is allowed with one warning", () => {
    const r = stop(repo("close/s1", null, false), true);
    expect(r.code).toBe(0);
    expect(r.err.trim().split("\n")).toHaveLength(1);
    expect(r.err).toContain("WARN [state-and-gates-guard]");
  });
  test("close/*: no default branch and no merge-base are refused like a slice branch", () => {
    const d = repo("close/s1", null, true, "trunk");
    sh(d, "git branch -q -D trunk side");
    expect(stop(d).err).toContain("no default branch");
    const o = tmp("sg-");
    sh(o, "git init -q -b main && git commit -q --allow-empty -m a && git checkout -q --orphan close/s1 && git commit -q --allow-empty -m b");
    expect(stop(o).err).toContain("no merge-base");
  });
  // The no-merge-base refusal.
  test("slice/*: an orphan branch has no merge-base: refused, and a repeat stop is allowed with one warning", () => {
    const d = tmp("sg-");
    sh(d, "git init -q -b main && git commit -q --allow-empty -m a && git checkout -q --orphan slice/s1 && git commit -q --allow-empty -m b");
    const r = stop(d);
    expect(r.code).toBe(2);
    expect(r.err).toContain("no merge-base");
    const again = stop(d, true);
    expect(again.code).toBe(0);
    expect(again.err.trim().split("\n")).toHaveLength(1);
    expect(again.err).toContain("WARN [state-and-gates-guard]");
  });
  // Spec AC-8: the orchestrator's session on main stops whatever a slice worktree beside it holds.
  test("real layout: session on main beside a slice worktree without gates.md stops with exit 0", () => {
    const base = tmp("sg-real-"), main = join(base, "main");
    mkdirSync(main);
    sh(main, "git init -q -b main && echo a > STATE.md && git add STATE.md && git commit -q -m base && git worktree add -q ../wt-002 -b slice/002-x");
    mkdirSync(join(base, "wt-002/docs/slices/002-x"), { recursive: true });
    writeFileSync(join(base, "wt-002/docs/slices/002-x/brief.md"), "# 002 · x — brief\n");
    sh(join(base, "wt-002"), "git add docs && git commit -q -m brief");
    const r = stop(main);
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    expect(stop(join(base, "wt-002")).code).toBe(2);
  });
});
