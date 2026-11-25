// Runs mandate-check (source) against every committed fixture (HARNESS.md §11: every check ships with a fixture it must FAIL on), plus rule-level cases.
import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Project } from "./lib/common";
import { currentSlice } from "./lib/budgets";
import { assemble, repoVersion } from "./assemble";
import { fixtureSuite, fixtures, pinned, makeRun, fails } from "./lib/fixture-suite";

const script = join(import.meta.dir, "mandate-check.ts");
const run = makeRun(script);
fixtureSuite(script);

for (const o of [{ profile: "minimal", ui: "no", db: "no" }, { profile: "standard", ui: "no", db: "no" }, { profile: "full", ui: "yes", db: "yes" }] as const) {
  test(`templates assembled at ${o.profile} (UI: ${o.ui} · DB: ${o.db}) pass`, () => {
    const dir = mkdtempSync(join(tmpdir(), "sc-"));
    try {
      assemble(dir, o);
      const r = run(dir, {}); // real VERSION file
      expect(r.rows.filter((x) => x.rule !== "H10")).toEqual([]); // the templates' own placeholders warn under H10, and nothing else
      expect(r.rows.filter((x) => x.level !== "WARN")).toEqual([]);
      expect(r.code).toBe(0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}

test("assembled templates fail when the declared version is two minors behind VERSION", () => {
  const dir = mkdtempSync(join(tmpdir(), "sc-"));
  try {
    const [maj, min] = repoVersion().split(".").map(Number);
    assemble(dir, { profile: "standard", version: `${maj}.${min - 2}.0` });
    expect(fails(run(dir, {})).map((x) => x.rule)).toEqual(["S5"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a missing or non-directory root exits 2 with a message", () => {
  for (const bad of [join(fixtures, "no-such-dir"), join(fixtures, "VERSION")]) {
    const r = run(bad);
    expect(r.code).toBe(2);
    expect(r.err).toContain("project root");
  }
});

test("current slice is the newest open folder with a brief, not the last by name", () => {
  const dir = mkdtempSync(join(tmpdir(), "sc-"));
  try {
    const mk = (id: string, t: number, brief = true) => {
      mkdirSync(join(dir, "docs/slices", id), { recursive: true });
      if (brief) writeFileSync(join(dir, "docs/slices", id, "brief.md"), "x\n");
      utimesSync(join(dir, "docs/slices", id), t, t);
    };
    mk("ABC-99", 2000); mk("ABC-241", 3000); mk("_template", 4000); mk("ABC-300", 5000, false);
    expect(currentSlice(new Project(dir))).toBe("docs/slices/ABC-241/brief.md");
    mk("ABC-99", 6000);
    expect(currentSlice(new Project(dir))).toBe("docs/slices/ABC-99/brief.md");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// --- helpers ---
function withProject(o: Parameters<typeof assemble>[1], edit: (dir: string) => void, check: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "sc-"));
  try { assemble(dir, o); edit(dir); check(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const sub = (dir: string, rel: string, from: RegExp | string, to: string) => {
  const f = join(dir, rel);
  const before = readFileSync(f, "utf8");
  const after = before.replace(from, to);
  expect(after, `no change in ${rel}`).not.toBe(before);
  writeFileSync(f, after);
};
const setDocsLine = (dir: string, line: string) => sub(dir, "docs/README.md", /^Harness:.*$/m, line);
const v = () => repoVersion();

test("docs line flags in any order are read (DB before UI), so UI: yes requires DESIGN.md", () => {
  withProject({ profile: "standard" }, (d) => setDocsLine(d, `Harness: mandate ${v()} · Profile: full · DB: no · UI: yes`), (d) => {
    const r = run(d, {});
    expect(r.rows.some((x) => x.rule === "S1" && x.level === "FAIL" && x.msg.includes("UI/DB"))).toBe(true);
  });
});

test("separators | and , and mixed key case are accepted", () => {
  for (const line of [`Harness: mandate ${v()} | profile: standard | db: no | ui: yes`, `harness: mandate ${v()}, Profile: Standard, DB: No, UI: Yes`]) {
    withProject({ profile: "standard" }, (d) => setDocsLine(d, line), (d) => {
      expect(fails(run(d, {})).some((x) => x.rule === "S1" && x.msg.includes("UI/DB"))).toBe(true);
    });
  }
});

test("docs and AGENTS.md disagreeing on UI or DB fails S7 naming the flag", () => {
  for (const [flag, agentsFrom, agentsTo] of [["UI", /ui: no/, "ui: yes"], ["DB", /db: no/, "db: yes"]] as const) {
    withProject({ profile: "standard" }, (d) => sub(d, "AGENTS.md", agentsFrom, agentsTo), (d) => {
      const s7 = fails(run(d, {})).filter((x) => x.rule === "S7");
      expect(s7.length).toBe(1);
      expect(s7[0].msg).toContain(flag);
    });
  }
});

test("AGENTS.md header keys are case-insensitive at Minimal", () => {
  withProject({ profile: "minimal", ui: "no" }, (d) => sub(d, "AGENTS.md", /profile: minimal/, "PROFILE: Minimal"), (d) => {
    expect(run(d, {}).rows.filter((x) => x.rule === "S8")).toEqual([]);
  });
});

test("an unclosed fence does not switch off section budgets; WARN B7", () => {
  withProject({ profile: "standard" }, (d) => {
    const extra = Array.from({ length: 30 }, (_, i) => `- extra ${i}`).join("\n");
    sub(d, "AGENTS.md", /^## 2\..*$/m, (m) => `\`\`\`\n${m}\n${extra}`);
  }, (d) => {
    const r = run(d, {});
    expect(r.rows.some((x) => x.rule === "B7" && x.level === "WARN" && x.msg.includes("unclosed code fence"))).toBe(true);
    expect(fails(r).some((x) => x.rule === "B2")).toBe(true);
  });
});

test("a major version apart fails S5 (1.8.0 against 0.8.0)", () => {
  withProject({ profile: "standard", version: "1.8.0" }, () => {}, (d) => {
    const r = run(d, pinned);
    expect(fails(r).map((x) => x.rule)).toEqual(["S5"]);
  });
});

test("two minors behind fails S5 for that reason (pinned base 1.2.0 against 1.4.0)", () => {
  const vf = join(mkdtempSync(join(tmpdir(), "sc-v-")), "VERSION");
  writeFileSync(vf, "1.4.0\n");
  withProject({ profile: "standard", version: "1.2.0" }, () => {}, (d) => {
    const r = run(d, { MANDATE_VERSION_FILE: vf });
    expect(fails(r).map((x) => x.rule)).toEqual(["S5"]);
    expect(fails(r)[0].msg).toContain("more than one minor");
  });
  withProject({ profile: "standard", version: "1.3.0" }, () => {}, (d) => {
    expect(fails(run(d, { MANDATE_VERSION_FILE: vf }))).toEqual([]);
  });
});

test("AGENTS.md header comment over 3 lines fails B2", () => {
  withProject({ profile: "standard" }, (d) => sub(d, "AGENTS.md", /^(<!-- Budget.*)$/m, "$1\n<!-- a -->\n<!-- b -->\n<!-- c -->"), (d) => {
    expect(fails(run(d, {})).some((x) => x.rule === "B2" && x.msg.includes("header comment"))).toBe(true);
  });
});

test("a fence indented four spaces is not a fence", () => {
  withProject({ profile: "standard" }, (d) => {
    const extra = Array.from({ length: 30 }, (_, i) => `- extra ${i}`).join("\n");
    sub(d, "AGENTS.md", /^## 2\..*$/m, (m) => `${m}\n    \`\`\`\n## 9. stray\n${extra}`);
  }, (d) => {
    expect(run(d, {}).rows.some((x) => x.rule === "B7")).toBe(false);
  });
  withProject({ profile: "standard" }, (d) => {
    const extra = Array.from({ length: 30 }, (_, i) => `- extra ${i}`).join("\n");
    sub(d, "AGENTS.md", /^## 2\..*$/m, (m) => `${m}\n    \`\`\`\n${extra}`);
  }, (d) => {
    // the indented marker opens nothing, so the 30 lines count against section 2
    const r = run(d, {});
    expect(r.rows.some((x) => x.rule === "B7")).toBe(false);
    expect(fails(r).some((x) => x.rule === "B2")).toBe(true);
  });
});

test("slice tie-break with identical mtime picks the larger numeric prefix and names it", () => {
  const dir = mkdtempSync(join(tmpdir(), "sc-"));
  try {
    for (const id of ["9-old", "10-new", "2-mid"]) {
      mkdirSync(join(dir, "docs/slices", id), { recursive: true });
      writeFileSync(join(dir, "docs/slices", id, "brief.md"), "x\n");
      utimesSync(join(dir, "docs/slices", id), 5000, 5000);
    }
    expect(currentSlice(new Project(dir))).toBe("docs/slices/10-new/brief.md");
    // and the slice is named in the B5 message
    writeFileSync(join(dir, "docs/slices/10-new/brief.md"), "x\n".repeat(200));
    for (const [f, n] of [["AGENTS.md", 150], ["CLAUDE.md", 20], ["STATE.md", 80], ["docs/README.md", 100]] as const) {
      mkdirSync(join(dir, f, ".."), { recursive: true });
      writeFileSync(join(dir, f), "x\n".repeat(n));
    }
    mkdirSync(join(dir, ".claude/rules"), { recursive: true });
    writeFileSync(join(dir, ".claude/rules/a.md"), "x\n".repeat(51));
    expect(run(dir).rows.some((x) => x.rule === "B5" && x.msg.includes("10-new"))).toBe(true);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a missing UI/DB flag at Standard warns under S1 and names the file", () => {
  withProject({ profile: "standard" }, (d) => { setDocsLine(d, `Harness: mandate ${v()} · Profile: standard · DB: no`); sub(d, "AGENTS.md", / · ui: no/, ""); }, (d) => {
    const r = run(d, {});
    expect(r.rows.some((x) => x.rule === "S1" && x.level === "WARN" && x.msg.startsWith("UI: yes"))).toBe(true);
    expect(r.code).toBe(0);
  });
});

// --- declarations ---
import { withHistory } from "./lib/fixture-git";
const at = (name: string) => run(withHistory(join(fixtures, name)));

test("K4: a changed bare schema.ts is not a schema source, so the generated schema.md stays fresh", () => {
  expect(at("pass-k4-bare-schema-ts").rows.filter((x) => x.rule === "K4")).toEqual([]);
});

test("K2: waits-on turns the 30-day FAIL into a WARN that names what it waits on", () => {
  const k2 = at("K2-waits-warn").rows.filter((x) => x.rule === "K2");
  expect(k2.map((x) => x.level)).toEqual(["WARN"]);
  expect(k2[0].msg).toContain("the vendor security review");
});

test("tracked files only: an untracked HANDOVER.md is not an S2 finding, a tracked one is", () => {
  expect(at("pass-untracked-invisible").rows.filter((x) => x.rule === "S2")).toEqual([]);
  expect(at("S2-tracked").rows.filter((x) => x.rule === "S2").length).toBe(1);
});

test("pass-generated-declared: a declared generated document with a fresh source raises no K4", () => {
  expect(at("pass-generated-declared").rows.filter((x) => x.rule === "K4")).toEqual([]);
});

// --- archive and records are inert ---
test("archive inert: the same AGENTS.md and roadmap fail E5 and O1 once moved out of docs/_archive", () => {
  const { cpSync, renameSync } = require("node:fs");
  const d = mkdtempSync(join(tmpdir(), "sc-"));
  cpSync(join(fixtures, "pass-archive-inert"), d, { recursive: true });
  expect(fails(run(d)).filter((x) => x.rule === "E5" || x.rule === "O1")).toEqual([]);
  renameSync(join(d, "docs/_archive/old-tool"), join(d, "tools"));
  renameSync(join(d, "docs/_archive/roadmap-2025.md"), join(d, "docs/roadmap-2025.md"));
  const rules = fails(run(d)).map((x) => x.rule);
  expect(rules).toContain("E5");
  expect(rules).toContain("O1");
  rmSync(d, { recursive: true, force: true });
});

// Rule S9 beside a vendored bundle: each fixture fails for its own reason and no other (each branch of vendoredBeside).
test("S9 fixtures: each fails for its own reason only", () => {
  const reasons: Record<string, string[]> = {
    "S9-rules-missing": [".mandate/RULES.md missing beside the vendored bundle"],
    "S9-rules-noversion": [".mandate/RULES.md has no version line"],
    "S9-rules-version": [".mandate/RULES.md is 0.7.1 but the vendored bundle is 0.7.2"],
    "S9-gate-missing": [".mandate/gate-check.mjs missing beside the vendored bundle"],
    "S9-gate-noversion": [".mandate/gate-check.mjs has no version line"],
    "S9-gate-version": [".mandate/gate-check.mjs is 0.7.1 but the vendored bundle is 0.7.2"],
    // no banner on the bundle: only its own FAIL; the page and gate-check, of another version, are checked for presence only
    "S9-bundle-nobanner": ["vendored bundle has no `// mandate-check-version: x.y.z` comment"],
  };
  for (const [name, want] of Object.entries(reasons)) {
    const got = fails(run(withHistory(join(fixtures, name)), pinned)).filter((x) => x.rule === "S9").map((x) => x.msg);
    expect(got.length, name).toBe(want.length);
    want.forEach((w, i) => expect(got[i], name).toContain(w));
  }
});

test("ST2-scaffold: the scaffold's verified line warns on the first commit and fails from the second", () => {
  const warn = at("ST2-scaffold-warn").rows.filter((x) => x.rule === "ST2");
  expect(warn.map((x) => x.level)).toEqual(["WARN"]);
  expect(warn[0].msg).toBe("the scaffold's verified line, on the first commit: put this commit's short hash in place of 0000000 and commit; from the second commit ST2 fails");
  expect(at("ST2-scaffold").rows.filter((x) => x.rule === "ST2").map((x) => `${x.level} ${x.msg}`)).toEqual(["FAIL commit 0000000 is not in this repository"]);
});

// Rule H10 (scripts/lib/unfilled.ts): which files fail, which warn, and the profile and record that turn the FAIL arm on.
test("H10: a placeholder in AGENTS.md section 2 or STATE.md's Now fails at Standard once a slice is on record; elsewhere it warns", () => {
  const rows = (name: string) => at(name).rows.filter((x) => x.rule === "H10").map((x) => `${x.level} ${x.msg}`);
  expect(rows("H10-agents")).toEqual(["FAIL template placeholder `<cmd>` left unfilled in AGENTS.md section 2, where every agent finds the commands; fill it"]);
  expect(rows("H10-state")).toHaveLength(1);
  expect(rows("H10-state")[0]).toStartWith("FAIL template placeholder `<What is live");
  expect(rows("H10-warn")).toEqual(["WARN 2 unfilled template placeholders, first `<One paragraph.>`; replace each with this project's own text, or delete the line"]);
  expect(rows("pass-h10")).toEqual([]);
});
test("H10: at the Minimal profile a placeholder in AGENTS.md section 2 or STATE.md's Now only warns", () => {
  const h10 = at("pass-h10-minimal").rows.filter((x) => x.rule === "H10");
  expect(h10.map((x) => x.level)).toEqual(["WARN", "WARN", "WARN"]);
});
test("K2: a brief waiting on the owner warns that the work waits, and never tells an agent to decide", () => {
  const k2 = at("K2-waits-owner-warn").rows.filter((x) => x.rule === "K2");
  expect(k2.map((x) => x.level)).toEqual(["WARN"]);
  expect(k2[0].msg).toContain("waiting on the owner (OQ-03); the work it blocks waits for the ruling (`.mandate/RULES.md`, section 4)");
  expect(k2[0].msg).not.toMatch(/accept, reject/);
});

// Lookalikes (review round 1, F6): a copy of a fixture changed in one place, which each predicate must tell apart.
const variant = (name: string, rel: string, edit: (s: string) => string) => {
  const { cpSync } = require("node:fs");
  const d = mkdtempSync(join(tmpdir(), "look-"));
  cpSync(join(fixtures, name), d, { recursive: true });
  writeFileSync(join(d, rel), edit(readFileSync(join(d, rel), "utf8")));
  return run(withHistory(d));
};
test("K2 lookalike: a waits-on line that names the owner after other words is not waiting on the owner", () => {
  const k2 = variant("K2-waits-owner-warn", "docs/decisions/0001-example.md", (s) => s.replace("waits-on: the owner (OQ-03)", "waits-on: the vendor, not the owner (OQ-03)")).rows.filter((x) => x.rule === "K2");
  expect(k2.map((x) => x.level)).toEqual(["WARN"]);
  expect(k2[0].msg).toContain("waiting on the vendor, not the owner (OQ-03); accept, reject or deprecate when it lands");
});
test("ST2 lookalike: commit 0000000 without the scaffold's own words fails on the first commit", () => {
  const st2 = variant("ST2-scaffold-warn", "STATE.md", (s) => s.replace("by scaffold, nothing committed yet", "by review")).rows.filter((x) => x.rule === "ST2");
  expect(st2.map((x) => `${x.level} ${x.msg}`)).toEqual(["FAIL commit 0000000 is not in this repository"]);
});
test("H10 lookalike: a placeholder in AGENTS.md section 4, after section 2, warns and does not fail", () => {
  const h10 = variant("H10-agents", "AGENTS.md", (s) => s.replace("- Never: filled", "- Never: `<cmd>`")).rows.filter((x) => x.rule === "H10");
  expect(h10.map((x) => x.level)).toEqual(["FAIL", "WARN"]);
  expect(h10[0].msg).toContain("in AGENTS.md section 2");
  expect(h10[1].msg).toBe("1 unfilled template placeholder, first `<cmd>`; replace each with this project's own text, or delete the line");
});
