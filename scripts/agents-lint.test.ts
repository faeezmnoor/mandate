// Agents and skills A1–A3, the read-first budgets B8, B9 and the harness-audit line ST7: each fail fixture has a passing twin
// at the boundary that reports nothing for the same rule; names compare whole, never by prefix.
import { expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SHARED_ROLES, SHARED_SKILLS, sharedName } from "./lib/agents";
import { fixtures, makeRun } from "./lib/fixture-suite";
import { READ_FIRST_FAIL_FROM, budgets } from "./lib/budgets";
import { Project } from "./lib/common";
import { withHistory } from "./lib/fixture-git";

const run = makeRun(join(import.meta.dir, "mandate-check.ts"));
const twins: [string, string[]][] = [
  ["pass-b8-600", ["B8"]], ["pass-b9-6000", ["B9"]], ["pass-a1-declared", ["A1", "A2"]], ["pass-a1-40", ["A1", "A2", "A3"]], ["pass-a1-specialist", ["A1", "A2"]], ["pass-a1-specialist-lookalike", ["A1", "A2"]],
  ["pass-a2-80", ["A2"]], ["pass-a3-150", ["A3"]], ["pass-a1-kinds", ["A1"]],
  ["pass-st7-current", ["ST7"]], ["pass-st7-standard", ["ST7"]], ["pass-minimal", ["ST7"]],
  ["pass-h6-plugin", ["H6"]],
];
for (const [name, rules] of twins)
  test(`${name}: no ${rules.join(", ")} finding at the boundary`, () => {
    const r = run(withHistory(join(fixtures, name)));
    expect(r.rows.filter((x) => rules.includes(x.rule))).toEqual([]);
  });

test("sharedName: like with like, the whole name or the name after one project prefix; never a prefix or substring", () => {
  expect(sharedName("builder", "agent")).toBe("builder");
  expect(sharedName("abc-builder", "agent")).toBe("builder");
  expect(sharedName("ABC-Deliver", "skill")).toBe("deliver");
  expect(sharedName("ab-design-process", "skill")).toBe("design-process");
  expect(sharedName("design-process", "skill")).toBe("design-process");
  for (const n of ["abc-builders", "rebuilder", "builder-x", "fix-passes", "acme-checks", "seller-panel", "-builder", "qa2"]) {
    expect(sharedName(n, "agent")).toBeNull();
    expect(sharedName(n, "skill")).toBeNull();
  }
});

test("sharedName: an agent never matches a shared skill, a skill never matches a shared role", () => {
  expect(sharedName("acme-qa", "skill")).toBeNull();
  expect(sharedName("acme-qa", "agent")).toBe("qa");
  expect(sharedName("abc-review", "agent")).toBeNull();
  expect(sharedName("abc-review", "skill")).toBe("review");
});

test("sharedName: a specialist the repository declares never matches; an undeclared one is compared like any local name", () => {
  const declared = new Set(["release-qa", "security"]);
  for (const n of ["release-qa", "security"]) expect(sharedName(n, "agent", declared)).toBeNull();
  expect(sharedName("release-qa", "agent")).toBe("qa");
  expect(sharedName("xyz-release-qa", "agent", declared)).toBeNull();
  expect(sharedName("xyz-qa", "agent", declared)).toBe("qa");
});

test("sharedName: a shared role's own name declared under specialists: is still the shared role", () => {
  expect(sharedName("builder", "agent", new Set(["builder"]))).toBe("builder");
  expect(sharedName("builders", "agent", new Set(["builders"]))).toBeNull();
});

test("specialists: the key and the names match in any case; an undeclared specialist over 40 lines fails A1", () => {
  const d = join(mkdtempSync(join(tmpdir(), "a1-spec-")), "x");
  cpSync(join(fixtures, "pass-a1-specialist"), d, { recursive: true });
  const wf = join(d, "docs/workflow.md");
  writeFileSync(wf, readFileSync(wf, "utf8").replace("- specialists: [release-qa]", "- Specialists: [Release-QA]"));
  expect(run(d).rows.filter((x) => x.rule === "A1")).toEqual([]);
  writeFileSync(wf, readFileSync(wf, "utf8").replace("- Specialists: [Release-QA]", "- specialists: [release-qas]"));
  expect(run(d).rows.filter((x) => x.rule === "A1").map((x) => x.level)).toEqual(["FAIL"]);
});

test("local-overrides: the key and the names match in any case", () => {
  const d = join(mkdtempSync(join(tmpdir(), "a1-case-")), "x");
  cpSync(join(fixtures, "pass-a1-declared"), d, { recursive: true });
  const wf = join(d, "docs/workflow.md");
  writeFileSync(wf, readFileSync(wf, "utf8").replace("- local-overrides: [abc-builder]", "- Local-Overrides: [ABC-Builder]"));
  expect(run(d).rows.filter((x) => x.rule === "A1")).toEqual([]);
  const agents = join(d, ".claude/agents");
  renameSync(join(agents, "abc-builder.md"), join(agents, "tmp.md"));
  renameSync(join(agents, "tmp.md"), join(agents, "Abc-Builder.md"));
  writeFileSync(wf, readFileSync(wf, "utf8").replace("[ABC-Builder]", "[abc-builder]"));
  expect(run(d).rows.filter((x) => x.rule === "A1")).toEqual([]);
  writeFileSync(wf, readFileSync(wf, "utf8").replace("[abc-builder]", "[abc-builders]"));
  expect(run(d).rows.filter((x) => x.rule === "A1").map((x) => x.level)).toEqual(["FAIL"]);
});

test("the shared name lists equal the plugin's agents/ and skills/", () => {
  const root = join(import.meta.dir, "..");
  expect([...SHARED_ROLES].sort()).toEqual(readdirSync(join(root, "agents")).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort());
  expect([...SHARED_SKILLS].sort()).toEqual(readdirSync(join(root, "skills")).sort());
});

test("H6 in shared plugin folders: a handle built on the owner name fails only in the plugin repository", () => {
  const d = join(mkdtempSync(join(tmpdir(), "h6-plugin-")), "x");
  cpSync(join(fixtures, "H6-plugin"), d, { recursive: true });
  expect(run(d).rows.filter((x) => x.rule === "H6").map((x) => x.level)).toEqual(["FAIL"]);
  rmSync(join(d, ".claude-plugin"), { recursive: true });
  expect(run(d).rows.filter((x) => x.rule === "H6")).toEqual([]);
});

test("B8 and B9 before 2026-12-14 warn and name the date they fail from; from it they fail without that note", () => {
  for (const id of ["B8", "B9"]) {
    const warn = run(withHistory(join(fixtures, `${id}-warn`))).rows.filter((x) => x.rule === id);
    expect(warn[0].msg).toContain("it fails from 2026-12-14");
    const fail = run(withHistory(join(fixtures, id))).rows.filter((x) => x.rule === id);
    expect(fail[0].msg).not.toContain("it fails from");
  }
});

test("B8 and B9 without git history are dated by the clock: WARN on 2026-12-13, FAIL on 2026-12-14 (injected clock)", () => {
  for (const id of ["B8", "B9"]) {
    const d = mkdtempSync(join(tmpdir(), "b89-clock-"));
    cpSync(join(fixtures, id), d, { recursive: true });
    for (const [day, level] of [["2026-12-13", "WARN"], ["2026-12-14", "FAIL"]]) {
      const p = new Project(d);
      budgets(p, () => new Date(`${day}T12:00:00Z`));
      expect(p.findings.filter((x) => x.rule === id).map((x) => x.level)).toEqual([level]);
    }
  }
});

test("B8 and B9 in STANDARD.md name the switch date the code uses, never the old warn-only wording", () => {
  const bullet = readFileSync(join(import.meta.dir, "..", "STANDARD.md"), "utf8").split("\n").find((l) => l.startsWith("- Budgets (B1–B9)")) ?? "";
  expect(bullet).toContain(`WARN before ${READ_FIRST_FAIL_FROM} and FAIL from it`);
  expect(bullet).not.toMatch(/B8 and B9 warn\b/);
});

// The Stop hook no longer asks a slice branch for STATE.md: it is written at the CLOSE, after the merge.
test("no STATE.md wording about a slice branch (changed or unchanged) returns to the old order", () => {
  const root = join(import.meta.dir, "..");
  for (const f of ["STANDARD.md", "scripts/hooks/README.md", "skills/gates/SKILL.md", "skills/deliver/SKILL.md"]) {
    const text = readFileSync(join(root, f), "utf8");
    expect(text, f).not.toMatch(/STATE\.md (changed|unchanged)/);
  }
});
