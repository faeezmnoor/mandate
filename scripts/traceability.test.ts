// Traceability (FOUNDATIONS.md §8): every rule, role, skill and check cites the requirement it implements, and every
// cited requirement exists. What this test catches, mechanically:
// - A rule paragraph of HARNESS.md is any line of sections 1 to 12 (from the heading "## 1." on) that is not blank,
//   not a heading and not a table row. It must end with a citation group such as "(T6.1)" or "(T5.3, T5.4)", and a
//   line that is not a list item must also start with a bold lead ("**"). One exception: a numbered list item with no
//   bold lead may omit its citation when the paragraph that introduces its list ends with one (the steps of §4).
// - A bold lead is bold text ending in a full stop ("**Rule.**"); a line holds at least as many citation groups as bold
//   leads, so a second bold-led rule inside a cited line fails.
// - Every table of sections 1 to 12 is a rule table: today the layers (§1), the file map (§2), the profiles (§3), the
//   sections of AGENTS.md (§5), STATE.md's sections (§6), the slice files (§7), the shared roles (§10), the staleness
//   limits and the Hygiene rules (§11). The header's last cell is "Requirement", and every other row's last cell is a
//   list of requirement ids.
// - A line of sections 1 to 12 that holds MUST, SHOULD or MAY in capitals sits in a paragraph, list item, table row or
//   heading that carries a citation (a heading carries it on its own line; an uncited numbered item, in its list's
//   introducing paragraph).
// - A line budget of a file that the §2 table gives a number appears only there: a sentence outside that table that
//   names the file (by its path, or for a path with a placeholder by its folder) and, within the next 100 characters,
//   a number followed by "line" or "lines" (not a section number such as "§6 line") fails.
// - The preamble (before "## 1.") holds only the title, the self-description (a line starting "Mandate is a harness for
//   Claude Code") and one reading line starting "This document is the harness reference".
// - The second-level headings from "## 1." on are exactly SECTIONS, in order, because FOUNDATIONS.md cites them by number.
// - A role is agents/*.md, a skill is skills/*/SKILL.md: each holds a line "Implements: T<n>.<m>[, T<n>.<m>…]" within
//   its first 15 lines after the frontmatter.
// - A check is a rule id of mandate-check (RULES in scripts/lib/common.ts): scripts/README-lint.md holds a table
//   row "| <id> | … |" for each, naming at least one requirement.
// - A requirement exists when FOUNDATIONS.md defines it as a list item "- **T<n>.<m>**".
// What it cannot catch, and a reviewer must: a rule written in plain prose with no normative word in capitals inside a
// cited paragraph or list item (a second rule mid-line, or a bold lead ending in a colon); a rule written as a heading
// that carries a citation or holds no normative word; a rule placed as a row of the preamble's names table; a budget
// restated without the file's path, without the word "lines" or further than 100 characters on; and whether a citation is the right one.
// The checker functions are proven on failing samples before they read the real files.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RULES } from "./lib/common";

const root = join(import.meta.dir, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const ID = /T\d+\.\d+/g;
const CITATION = /\((T\d+\.\d+)(, T\d+\.\d+)*\)$/;
const GROUP = /\(T\d+\.\d+(?:, T\d+\.\d+)*\)/g;
const LEAD = /\*\*[^*]+?\.\*\*/g;
const IDS = /^T\d+\.\d+(, T\d+\.\d+)*$/;
const COUNT = /(?<!§|sections? )\b\d[\d,]*[ -]lines?\b/;
export const SECTIONS = ["## 1. Layers", "## 2. Canonical file map", "## 3. Profiles", "## 4. Greenfield kickoff order", "## 5. The entry file",
  "## 6. State and handover", "## 7. Planning documents", "## 8. Technical documents", "## 9. Design documents",
  "## 10. Agents and skills", "## 11. Hygiene and enforcement", "## 12. Migration"];

export function requirementIds(foundations: string): Set<string> {
  return new Set([...foundations.matchAll(/^- \*\*(T\d+\.\d+)\*\*/gm)].map((m) => m[1]));
}

/** Rule paragraphs of sections 1 to 12 that break the rule, as "line: reason". */
export function paragraphProblems(standard: string): string[] {
  const out: string[] = [];
  let on = false, introCited = false;
  standard.split("\n").forEach((raw, i) => {
    const l = raw.trimEnd();
    if (/^## 1\./.test(l)) on = true;
    if (!on || !l.trim()) return;
    if (l.startsWith("#") || l.startsWith("|")) { introCited = false; return; }
    const item = /^\s*(- |\d+\. )/.test(l);
    if (!item) introCited = CITATION.test(l);
    if (!item && !l.startsWith("**")) out.push(`${i + 1}: no bold lead`);
    if (!CITATION.test(l)) { if (!(introCited && /^\d+\. (?!\*\*)/.test(l))) out.push(`${i + 1}: no citation at the end`); }
    else if ((l.match(LEAD) ?? []).length > (l.match(GROUP) ?? []).length) out.push(`${i + 1}: more bold leads than citations`);
  });
  if (!on) out.push("no section 1 heading");
  return out;
}

/** Rows of the rule tables in sections 1 to 12 whose last cell is not a list of requirement ids, as "line: reason". */
export function tableProblems(standard: string): string[] {
  const out: string[] = [];
  let on = false, header = true;
  standard.split("\n").forEach((raw, i) => {
    const l = raw.trim();
    if (/^## 1\./.test(l)) on = true;
    if (!on) return;
    if (!l.startsWith("|")) { header = true; return; }
    if (/^\|[\s|:-]+\|$/.test(l)) return;
    const cells = l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const last = cells[cells.length - 1];
    if (header) { if (last !== "Requirement") out.push(`${i + 1}: table header's last cell is not "Requirement"`); header = false; }
    else if (!IDS.test(last)) out.push(`${i + 1}: table row without requirement ids`);
  });
  return out;
}

/** Lines of the preamble that are neither the title, the self-description nor the reading line. */
export function preambleProblems(standard: string): string[] {
  const lines = standard.split("\n");
  const end = lines.findIndex((l) => /^## 1\./.test(l));
  const out: string[] = [];
  let reading = 0, self = 0;
  lines.slice(0, end < 0 ? lines.length : end).forEach((l, i) => {
    if (i === 0 && /^# /.test(l)) return;
    if (!l.trim()) return;
    if (l.startsWith("Mandate is a harness for Claude Code") && ++self === 1) return;
    if (l.startsWith("This document is the harness reference") && ++reading === 1) return;
    out.push(`${i + 1}: not allowed in the preamble`);
  });
  if (reading === 0) out.push("no reading line");
  return out;
}

/** The second-level headings from section 1 on, when they differ from SECTIONS. */
export function headingProblems(standard: string): string[] {
  const lines = standard.split("\n");
  const start = lines.findIndex((l) => /^## 1\./.test(l));
  const got = start < 0 ? [] : lines.slice(start).filter((l) => /^## /.test(l)).map((l) => l.trimEnd());
  return JSON.stringify(got) === JSON.stringify(SECTIONS) ? [] : [`headings are ${got.join(" / ")}`];
}

/** Lines of sections 1 to 12 holding MUST, SHOULD or MAY whose paragraph, item, row or heading carries no citation. */
export function normativeProblems(standard: string): string[] {
  const out: string[] = [];
  let on = false, introCited = false;
  standard.split("\n").forEach((raw, i) => {
    const l = raw.trim();
    if (/^## 1\./.test(l)) on = true;
    if (!on || !l) return;
    const heading = l.startsWith("#"), row = l.startsWith("|"), item = /^(- |\d+\. )/.test(l);
    if (heading || row) introCited = false; else if (!item) introCited = CITATION.test(l);
    if (!/\b(MUST|SHOULD|MAY)\b/.test(l)) return;
    const cited = heading ? GROUP.test(l) : row ? IDS.test(l.replace(/^\||\|$/g, "").split("|").pop()!.trim())
      : CITATION.test(l) || (item && introCited);
    GROUP.lastIndex = 0;
    if (!cited) out.push(`${i + 1}: a normative word without a citation`);
  });
  return out;
}

/** Budgets the §2 table gives as a number, by the name a sentence uses for the file. */
export function tableBudgets(standard: string): Map<string, number> {
  const lines = standard.split("\n");
  const start = lines.findIndex((l) => /^## 2\./.test(l)), end = lines.findIndex((l) => /^## 3\./.test(l));
  const out = new Map<string, number>();
  for (const l of lines.slice(start, end)) {
    if (!l.startsWith("|")) continue;
    const cells = l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const m = cells[3]?.match(/^(\d+)( each)?$/);
    if (!m) continue;
    const path = cells[0].replace(/\/[^/]*[<A-Z]{2,}[^/]*$/, "/");
    out.set(/[<]|NNNN/.test(cells[0]) ? path : cells[0], Number(m[1]));
  }
  return out;
}

/** Sentences outside the §2 table that name a file the table budgets and then a line count. */
export function budgetProblems(standard: string): string[] {
  const budgets = tableBudgets(standard);
  const out: string[] = [];
  let in3 = false;
  standard.split("\n").forEach((l, i) => {
    if (/^## /.test(l)) in3 = /^## 2\./.test(l);
    if (in3 && l.startsWith("|")) return;
    for (const sentence of l.split(/(?<=\.)\s+(?=[A-Z*])/)) {
      for (const name of budgets.keys()) {
        const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (name.endsWith("/") ? "" : "(?![\\w-])");
        const hits = [...sentence.matchAll(new RegExp(`(^|[^\\w/.-])${esc}`, "g"))];
        if (hits.some((h) => COUNT.test(sentence.slice(h.index!, h.index! + name.length + 101)))) out.push(`${i + 1}: a line budget for ${name} outside the §2 table`);
      }
    }
  });
  return out;
}

export function implementsLine(text: string): string[] | null {
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n").slice(0, 15);
  const l = body.find((x) => x.startsWith("Implements: "));
  if (!l) return null;
  const ids = l.match(ID) ?? [];
  return ids.length ? ids : null;
}

/** Rule ids without a README-lint row that names a requirement. */
export function ruleIdProblems(readme: string, ids: string[]): string[] {
  return ids.filter((id) => {
    const row = readme.split("\n").find((l) => l.startsWith(`| ${id} |`));
    return !row || !/T\d+\.\d+/.test(row);
  });
}

export function citedIds(text: string): string[] { return [...text.matchAll(ID)].map((m) => m[0]); }

describe("the checkers fail on planted defects", () => {
  const std = "# X\n## 1. A\n\n**Rule.** Text. (T1.1)\n\n| a | b |\n- item (T2.1, T3.1)\n";
  test("a well-formed sample passes", () => expect(paragraphProblems(std)).toEqual([]));
  test("a bold paragraph without a citation", () =>
    expect(paragraphProblems(std + "\n**Planted.** No citation.\n")).toEqual(["9: no citation at the end"]));
  test("a plain paragraph with a citation but no bold lead", () =>
    expect(paragraphProblems(std + "\nPlain prose. (T1.1)\n")).toEqual(["9: no bold lead"]));
  test("a citation in the middle of the line does not count", () =>
    expect(paragraphProblems(std + "\n**R.** See (T1.1) and more.\n")).toHaveLength(1));
  test("text before section 1 is not checked, and a file without section 1 fails", () => {
    expect(paragraphProblems("# X\nPreamble.\n## 1. A\n**R.** x (T1.1)\n")).toEqual([]);
    expect(paragraphProblems("# X\n**R.** x\n")).toEqual(["no section 1 heading"]);
  });
  test("a second bold lead inside a cited line needs its own citation", () =>
    expect(paragraphProblems(std + "\n**R.** One. **Hidden.** Two. (T1.1)\n")).toEqual(["9: more bold leads than citations"]));
  test("an uncited numbered item passes only under a cited introducing paragraph, and never with a bold lead", () => {
    const list = "## 1. A\n\n**Order.** Steps. (T1.1)\n\n1. One.\n2. Two.\n";
    expect(paragraphProblems(list)).toEqual([]);
    expect(paragraphProblems(list.replace(" (T1.1)", ""))).toHaveLength(3);
    expect(paragraphProblems(list + "3. **Step.** Three.\n")).toEqual(["7: no citation at the end"]);
    expect(paragraphProblems("## 1. A\n\n**R.** x (T1.1)\n\n- item\n")).toEqual(["5: no citation at the end"]);
  });
  test("a normative word needs a citation on its paragraph, item, row or heading", () => {
    const ok = "## 1. A\n\n**R.** It MUST hold. (T1.1)\n\n**O.** Steps. (T1.1)\n\n1. It MAY run.\n\n| a | Requirement |\n|---|---|\n| MUST x | T1.1 |\n";
    expect(normativeProblems(ok)).toEqual([]);
    expect(normativeProblems(ok + "\n#### It MUST hold\n")).toEqual(["13: a normative word without a citation"]);
    expect(normativeProblems(ok + "\n### It SHOULD hold (T1.1)\n")).toEqual([]);
    expect(normativeProblems(ok + "| MAY y | none |\n")).toEqual(["12: a normative word without a citation"]);
    expect(normativeProblems("# X\nIt MUST.\n## 1. A\n")).toEqual([]);
  });
  test("a line budget of a §2 file appears only in the §2 table", () => {
    const t = "## 2. Map\n\n| Path | Layer | Profile | Budget | Holds | Requirement |\n|---|---|---|---|---|---|\n| STATE.md | state | M | 80 | x | T6.1 |\n| docs/decisions/NNNN-slug.md | k | S | 80 each | x | T1.5 |\n| README.md | — | M | — | x | T8.1 |\n\n## 3. Profiles\n";
    expect([...tableBudgets(t).entries()]).toEqual([["STATE.md", 80], ["docs/decisions/", 80]]);
    expect(budgetProblems(t + "**S.** STATE.md (section 3) says what is done. (T6.1)\n")).toEqual([]);
    expect(budgetProblems(t + "**S.** STATE.md holds at most 90 lines. (T6.1)\n")).toEqual(["10: a line budget for STATE.md outside the §2 table"]);
    expect(budgetProblems(t + "**D.** A record in docs/decisions/ has at most 80 lines. (T1.5)\n")).toHaveLength(1);
    expect(budgetProblems(t + "**A.** An agent over 40 lines fails unless docs/workflow.md lists it. (T8.2)\n")).toEqual([]);
    expect(budgetProblems(t + "**N.** A nested file exists. It has at most 40 lines. (T6.2)\n")).toEqual([]);
    expect(budgetProblems(t + "**R.** A README.md of 20 lines. (T8.1)\n")).toEqual([]);
    expect(budgetProblems(t + "**L.** A rule in STATE.md §6 line one. (T6.1)\n")).toEqual([]);
  });
  test("a rule-table row needs requirement ids in its last cell, under a Requirement header", () => {
    const t = "## 1. A\n\n| X | Requirement |\n|---|---|\n| a | T1.1, T2.1 |\n";
    expect(tableProblems(t)).toEqual([]);
    expect(tableProblems(t + "| b | none |\n")).toEqual(["6: table row without requirement ids"]);
    expect(tableProblems("## 1. A\n\n| X | Y |\n|---|---|\n| a | T1.1 |\n")).toEqual(["3: table header's last cell is not \"Requirement\""]);
  });
  test("the preamble holds only the title, the self-description and the reading line", () => {
    const pre = "# M\n\nMandate is a harness for Claude Code: x.\n\nThis document is the harness reference; here.\n\n## 1. A\n";
    expect(preambleProblems(pre)).toEqual([]);
    expect(preambleProblems(pre.replace("## 1.", "**R.** x (T1.1)\n## 1."))).toEqual(["7: not allowed in the preamble"]);
    expect(preambleProblems("# M\n\n## 1. A\n")).toEqual(["no reading line"]);
    expect(preambleProblems(pre.replace("## 1.", "| a | b |\n## 1."))).toEqual(["7: not allowed in the preamble"]);
  });
  test("the section headings must be exactly the expected titles in order", () => {
    const ok = SECTIONS.join("\n\n**R.** x (T1.1)\n\n");
    expect(headingProblems(ok)).toEqual([]);
    expect(headingProblems(ok.replace("## 7.", "## 8."))).toHaveLength(1);
    expect(headingProblems(ok.replace("## 12. Migration", "## 12. Moves"))).toHaveLength(1);
  });
  test("an Implements line is required near the top, after the frontmatter", () => {
    expect(implementsLine("---\nname: a\n---\n# a\n\nImplements: T5.2, T7.3\n")).toEqual(["T5.2", "T7.3"]);
    expect(implementsLine("---\nname: a\n---\n# a\n")).toBeNull();
    expect(implementsLine("---\nname: a\n---\n# a\nImplements: nothing\n")).toBeNull();
    expect(implementsLine("---\nname: a\n---\n" + "x\n".repeat(20) + "Implements: T1.1\n")).toBeNull();
  });
  test("a rule id without a row, or with a row naming no requirement", () =>
    expect(ruleIdProblems("| S1 | x | T8.1 |\n| S2 | x | none |\n", ["S1", "S2", "S3"])).toEqual(["S2", "S3"]));
  test("requirement ids are read only from the requirement list items", () =>
    expect([...requirementIds("- **T1.1** a\n- **T1.2** b (T9.9)\n**T3.3** c\n")]).toEqual(["T1.1", "T1.2"]));
});

describe("the standard's text, roles, skills and checks cite requirements that exist", () => {
  const known = requirementIds(read("FOUNDATIONS.md"));
  const agents = readdirSync(join(root, "agents")).filter((f) => f.endsWith(".md")).map((f) => `agents/${f}`);
  const skills = readdirSync(join(root, "skills")).map((d) => `skills/${d}/SKILL.md`);

  test("FOUNDATIONS.md defines the requirements T1.1 to T10.2", () => {
    expect(known.has("T1.1")).toBe(true);
    expect(known.has("T10.2")).toBe(true);
    expect(known.size).toBeGreaterThan(40);
  });
  test("every rule paragraph of HARNESS.md sections 1 to 12 ends with a citation", () =>
    expect(paragraphProblems(read("HARNESS.md"))).toEqual([]));
  test("every row of a rule table in HARNESS.md sections 1 to 12 names its requirements", () =>
    expect(tableProblems(read("HARNESS.md"))).toEqual([]));
  test("every MUST, SHOULD or MAY in HARNESS.md sections 1 to 12 sits in a cited paragraph, item, row or heading", () =>
    expect(normativeProblems(read("HARNESS.md"))).toEqual([]));
  test("a line budget of a file in HARNESS.md's §2 table is stated only in that table", () =>
    expect(budgetProblems(read("HARNESS.md"))).toEqual([]));
  test("HARNESS.md's preamble holds only the self-description and the reading line", () =>
    expect(preambleProblems(read("HARNESS.md"))).toEqual([]));
  test("HARNESS.md's sections 1 to 12 carry the titles FOUNDATIONS.md cites, in order", () =>
    expect(headingProblems(read("HARNESS.md"))).toEqual([]));
  for (const f of [...agents, ...skills]) test(`${f} has an Implements line`, () => expect(implementsLine(read(f))).not.toBeNull());
  test("every rule id of mandate-check has a README-lint row naming a requirement", () =>
    expect(ruleIdProblems(read("scripts/README-lint.md"), Object.keys(RULES))).toEqual([]));
  test("every cited requirement exists in FOUNDATIONS.md", () => {
    const files = ["HARNESS.md", "scripts/README-lint.md", ...agents, ...skills];
    const unknown = files.flatMap((f) => citedIds(read(f)).filter((id) => !known.has(id)).map((id) => `${f}: ${id}`));
    expect(unknown).toEqual([]);
  });
});
