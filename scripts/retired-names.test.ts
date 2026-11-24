// Retired names (decision 0007): no tracked file may hold a name on the retired list (scripts/lib/retired-names.ts)
// outside its exemptions. The samples below are joined from words at run time, so this file does not match itself.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RETIRED, acceptedRecord, normalise, retiredHits, words } from "./lib/retired-names";

const root = join(import.meta.dir, "..");
const S = "stan" + "dard", Sc = S[0].toUpperCase() + S.slice(1), P = "pla" + "nt", Pc = "Pla" + "nt";
const fires = (s: string) => RETIRED.filter((r) => { r.re.lastIndex = 0; return r.re.test(normalise(s).flat); }).map((r) => r.name);
const hits = (s: string) => retiredHits("README.md", s);

function tracked(): string[] {
  const r = Bun.spawnSync(["git", "-C", root, "ls-files", "-z"]);
  if (r.exitCode !== 0) throw new Error("git ls-files failed");
  return r.stdout.toString().split("\0").filter(Boolean);
}

describe("the checker, on samples", () => {
  test("each row fires on its sample, in capitals, and split across a line break", () => {
    for (const r of RETIRED) {
      expect(fires(r.sample)).toContain(r.name);
      expect(fires(r.sample.toUpperCase())).toContain(r.name);
      const split = r.sample.replace(/ (?=\S+$)/, "\n   ");
      if (split !== r.sample) expect(hits(split).map((h) => h.replace(/^README\.md:\d+: /, ""))).toContain(r.name);
    }
  });
  test("the reintroductions the reviews found are caught", () => {
    const probes = [
      `${Sc}-check runs in CI.`, `see ${S}.md`, words("two", "main", "sessions"), words("feature", "ca" + "sts", "per", "slice"),
      words("write", "the", "task") + "\n" + words("brief", "first"), words("this", S, "says"), words("our", S, "says"),
      words("a", "written", S), `| ${Sc} check | 0 FAIL |`, words("the", "main", "agent", "session"), words("the", "evidence", "cells"),
      words("units", "of", "work"), words("the", "verification", "commands"),
      words("a", "full", "verification", "gate"), words("Claude", "Code's", "lead", "agents"), words("the", "plugin's", "git", "hook"),
      // slice 031: hyphenated and possessive forms, the Stop hook's retired event wording, the plural noun
      words("no", "lead" + "-agent", "here"), words("Mandate's", "git", "hook"), words("Mandate’s", "git", "hooks"), words("our", "git", "hook"),
      words("runs", "when", "the", "session", "tries", "to", "end"), words("refuses", "ending", "the", "session"),
      words("the", "first", "attempt", "to", "end", "the", "session"), words("The", "Full", "Verification", "Gates", "pass"),
      words("the", "full", "verification", "gates."),
      // fix round 1: every noun form main's row caught
      words("The", "full", "verification", "gates", "must", "pass", "before", "merge."), words("All", "full", "verification", "gates", "have", "passed."),
      words("the", "full", "verification", "gates", "should", "pass"), words("one", "of", "the", "full", "verification", "gates", "for", "CI"),
      words("the", "full", "verification", "gates", "that", "CI", "runs"),
    ];
    for (const p of probes) expect(hits(p).length).toBeGreaterThan(0);
  });
  test("a hit across a line break is reported on the line where it starts", () => {
    expect(hits(`first line\nwrite the ${words("task")}\n${words("brief", "here")}`)).toEqual([`README.md:2: ${RETIRED.find((r) => r.sample.endsWith(words("task", "brief")))!.name}`]);
  });
  test("the new names and plain English pass", () => {
    for (const s of ["HARNESS.md §3", "mandate-check", ".mandate/", "<!-- mandate: 0.1.0 · profile: full -->", "Harness: mandate 0.1.0 · Profile: standard",
      "MANDATE_GEN_DATE", "rule ST7 warns", "tenet T7", "the roster", "a slice", "the brief", "a gate", "a seeded defect", "the pre-flight check",
      "the single source of truth", "the orchestrator", "one review lane each", "the review\nlanes", "a list: ...STANDARD", "the Standard profile", "standard error",
      "Tier: B", "model tier A", "the full verification command", "Full verification commands", "the full\nverification command", "broadcast", "the main conversation", "block-dangerous-git",
      "a git-guardrails hook", "the full verification command gates the merge", "the full verification gates every merge", "the full verification gates each merge",
      "a git hook such as pre-commit", "the agent finishes its response", "the session ends when you close it"])
      expect(fires(s)).toEqual([]);
  });
  test(`the narrowed row (decision 0008): a ${P}ed fault passes, a ${P}ed defect is caught`, () => {
    const row = RETIRED.find((r) => r.re.source.includes("defect"))!;
    for (const s of [`a fault ${P}ed on purpose`, `a deliberately ${P}ed fault`, `${P}ed faults`, `the ${P}ed fault was caught`, "a seeded defect"])
      expect(fires(s)).toEqual([]);
    for (const s of [`a ${P}ed defect`, `${P}ed defects`, `${P}s a defect`, `${P}ing the defect`, `${P}ed the defect`, `a defect ${P}ed on purpose`])
      expect(fires(s)).toEqual([row.name]);
  });
  test(`the ${P}ed-defect row catches the listed forms (hyphenated, a word or two between, plural, capitalised, across a line break, after the noun, passive, bugs); a ${P}ed fault still passes`, () => {
    const row = RETIRED.find((r) => r.re.source.includes("defect"))!;
    for (const s of [`a ${P}ed-defect check`, `${P}ed a subtle defect`, `${P}s two defects`, `${Pc}ed defects prove it`,
      `a ${P}ed\ndefect`, `the defect we ${P}ed`, `each defect is ${P}ed`, `${P}ed bugs`])
      expect([s, fires(s)]).toEqual([s, [row.name]]);
    for (const s of [`a fault ${P}ed on purpose`, `a deliberately ${P}ed fault`, `${P}ed faults`, "a seeded defect"])
      expect([s, fires(s)]).toEqual([s, []]);
  });
  test(`the ${P}ed-defect row: the noun "${P}" passes, the verb beside a defect is caught`, () => {
    const row = RETIRED.find((r) => r.re.source.includes("defect"))!;
    for (const s of [`the power ${P} had two defects`, `a ${P} with bugs`, `the ${P}s were sold with defects`])
      expect([s, fires(s)]).toEqual([s, []]);
    for (const s of [`${P} a subtle defect`, `${P}s two defects`, `${P} defects in a copy`, `${Pc} the bug first`])
      expect([s, fires(s)]).toEqual([s, [row.name]]);
  });
  test("an exempt plain-English phrase does not shield a lookalike that only shares its first letters", () => {
    const last = RETIRED[RETIRED.length - 1];
    expect([`the ${S} settles it`, `the ${S} filesystem`, `the ${S} tooling`].map((x) => fires(x).includes(last.name))).toEqual([true, true, true]);
    expect([`the ${S} set`, `the ${S} files`, `the ${S} tool`].map((x) => fires(x).includes(last.name))).toEqual([false, false, false]);
  });
  test("an accepted record under docs/decisions/ is exempt by its frontmatter only", () => {
    const old = `${S.toUpperCase()}.md`;
    const rec = (fm: string, body = "") => `---\n${fm}\ndate: 2026-11-22\n---\n# Keep ${old}\n${body}`;
    expect(retiredHits("docs/decisions/0002-x.md", rec("status: accepted"))).toEqual([]);
    expect(retiredHits("docs/decisions/0009-x.md", rec("status: proposed"))).toHaveLength(1);
    // A body line that reads like frontmatter does not exempt a proposed record.
    expect(retiredHits("docs/decisions/0009-x.md", rec("status: proposed", "status: accepted\n---\n"))).toHaveLength(1);
    // A record elsewhere (a fixture, the example) is not an accepted record of this repository.
    expect(acceptedRecord("scripts/fixtures/K1/docs/decisions/0001-x.md", rec("status: accepted"))).toBe(false);
    expect(acceptedRecord("docs/example/unitconv/docs/decisions/0001-x.md", rec("status: accepted"))).toBe(false);
  });
  test("a decision-index row quoting an accepted record is exempt; a proposed one is not", () => {
    const old = `${S.toUpperCase()}.md`;
    const idx = `<!-- gen-decision-index -->\n| No. | Title | Status | Date |\n| 0002 | ${old} | accepted | 2026-11-22 |\n| 0009 | ${old} | proposed | 2026-11-23 |\n\nRun ${S}-check.\n`;
    expect(retiredHits("docs/README.md", idx)).toEqual([`docs/README.md:4: ${RETIRED[0].name}`, `docs/README.md:6: ${RETIRED[1].name}`]);
  });
});

describe("the repository", () => {
  test("no tracked file holds a retired name outside the exemptions", () => {
    const found: string[] = [];
    for (const f of tracked()) {
      let text: string;
      try { text = readFileSync(join(root, f), "utf8"); } catch { continue; } // a dangling fixture symlink
      if (text.includes("\0")) continue;
      found.push(...retiredHits(f, text));
    }
    expect(found).toEqual([]);
  });
});
