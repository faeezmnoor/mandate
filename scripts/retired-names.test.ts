// Retired names (decision 0007): a name that code depended on before Mandate was described as a harness, or a retired
// synonym of a glossary term (FOUNDATIONS.md §2), must not reappear in a tracked file. Exempt: accepted decision
// records, which keep their names as history, and the rows of a generated decision index that quote their titles.
// The names below are assembled from fragments at run time, so this file does not match itself.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const j = (s: string) => s.replaceAll("~", ""); // "~" splits each name in this file
const S = "stan" + "dard", ST = S.toUpperCase(), Ti = "ti" + "er", Ca = "ca" + "st", Pl = "pla" + "nt", La = "la" + "ne";

/** One row per retired name: what it was, and a pattern that finds it. */
export const RETIRED: { name: string; re: RegExp }[] = [
  { name: `${ST}.md (now HARNESS.md)`, re: new RegExp(`${ST}\\.md`) },
  { name: `${S}-check (now mandate-check)`, re: new RegExp(`${S}-check`) },
  { name: `.${S}/ (now .mandate/)`, re: new RegExp(`\\.${S}\\b`) },
  { name: `the ${S}: header key (now mandate:)`, re: new RegExp(`<!--\\s*${S}:`, "i") },
  { name: `the ${S}: declaration (now Harness:)`, re: new RegExp(`\\b${S}:\\s*mandate\\b`, "i") },
  { name: `${ST}_ variables (now MANDATE_)`, re: new RegExp(`\\b_?_?${ST}_[A-Z]`) },
  { name: `adopt-${S} (now adopt-mandate)`, re: new RegExp(`adopt-${S}`) },
  { name: `${Ti}: key or value (now profile:)`, re: new RegExp(`\\b${Ti}:\\s*<?(minimal|${S}|full)\\b`, "i") },
  { name: `--${Ti} (now --profile)`, re: new RegExp(`--${Ti}\\b`) },
  { name: `repository ${Ti} (now profile)`, re: new RegExp(`\\b(repository|minimal|${S}|full) ${Ti}s?\\b`, "i") },
  { name: "State rule ids (now ST1 to ST7)", re: new RegExp(j('((rules?|lint|check) ~T[1-7]\\b|T1[–-]~T7\\b|"T[1-7]"|\\bT[1-7]: "§)'), "i") },
  { name: `${Ca} (now roster)`, re: new RegExp(`\\b${Ca}\\b`, "i") },
  { name: j("un~it of work (now slice)"), re: new RegExp(j("\\bun~its? of work\\b"), "i") },
  { name: j("ta~sk brief (now brief)"), re: new RegExp(j("\\bta~sk[ -]briefs?\\b"), "i") },
  { name: j("dispatch pr~ompt (now brief)"), re: new RegExp(j("\\bdispatch pr~ompts?\\b"), "i") },
  { name: j("verification com~mand (now gate)"), re: new RegExp(j("\\bverification com~mands?\\b"), "i") },
  { name: j("evidence ce~ll (now stamp)"), re: new RegExp(j("\\bevidence ce~lls?\\b"), "i") },
  { name: `${Pl}ed defect or fault (now seeded defect)`, re: new RegExp(`\\b${Pl}(s|ed|ing)?\\b`, "i") },
  { name: j("pre-flight re~view (now pre-flight check, by the challenger)"), re: new RegExp(j("\\bpre-flight re~view"), "i") },
  { name: j("one ho~me (now single source of truth)"), re: new RegExp(j("\\bone[ -]ho~me\\b"), "i") },
  { name: j("main ses~sion (now orchestrator)"), re: new RegExp(j("\\bmain ses~sion\\b"), "i") },
  { name: `bare ${La} (now review ${La})`, re: new RegExp(`(?<!review[ -])\\b${La}s?\\b`, "i") },
  { name: "the names table (now the glossary)", re: new RegExp(j("Names used in th~is document")) },
  { name: `the ${S} as a name for Mandate`, re: new RegExp(`\\bthe ${S}(['’]s)?\\b(?! (profile|and full|files|set|repositories|error|output|input|library|tool)\\b)`, "i") },
];

/** An accepted decision record: under docs/decisions/, frontmatter status accepted. */
export function acceptedRecord(path: string, text: string): boolean {
  return /(^|\/)docs\/decisions\/\d{4}-[^/]+\.md$/.test(path) && /^---\n(?:[^\n]*\n)*?status:\s*accepted\s*\n(?:[^\n]*\n)*?---/.test(text);
}

/** "path:line: name" for every retired name in one file's text, skipping decision-index rows of accepted records. */
export function retiredHits(path: string, text: string): string[] {
  if (acceptedRecord(path, text)) return [];
  const out: string[] = [];
  let inIndex = false;
  text.split("\n").forEach((line, i) => {
    if (/<!-- gen-decision-index -->/.test(line)) inIndex = true;
    else if (inIndex && !line.startsWith("|")) inIndex = false;
    if (inIndex && /^\| \d{4} \|.*\| accepted \|/.test(line)) return;
    for (const r of RETIRED) if (r.re.test(line)) out.push(`${path}:${i + 1}: ${r.name}`);
  });
  return out;
}

function tracked(): string[] {
  const r = Bun.spawnSync(["git", "-C", root, "ls-files", "-z"]);
  if (r.exitCode !== 0) throw new Error("git ls-files failed");
  return r.stdout.toString().split("\0").filter(Boolean);
}

describe("the checker, on samples", () => {
  test("each row fires on its retired name", () => {
    const seeds = [`${ST}.md §3`, `bun ${S}-check.ts`, `copy .${S}/`, `<!-- ${S}: 0.1.0 -->`, `${S[0].toUpperCase()}${S.slice(1)}: mandate 0.1.0`,
      `${ST}_GEN_DATE`, `001-adopt-${S}`, `${Ti}: full`, `--${Ti} minimal`, `the repository ${Ti}`, j("rule T~7 warns"), `## ${Ca[0].toUpperCase()}${Ca.slice(1)}`,
      j("a un~it of work"), j("the ta~sk brief"), j("the dispatch pr~ompt"), j("the verification com~mand"), j("an evidence ce~ll"), `${Pl} a fault`,
      j("the pre-flight re~view"), j("one ho~me"), j("the main ses~sion"), `one ${La} each`, j("Names used in th~is document"), `the ${S}'s rules`];
    expect(seeds).toHaveLength(RETIRED.length);
    seeds.forEach((s, i) => expect(RETIRED[i].re.test(s)).toBe(true));
  });
  test("the new names and plain English pass", () => {
    for (const s of ["HARNESS.md §3", "mandate-check", ".mandate/", "<!-- mandate: 0.1.0 · profile: full -->", "Harness: mandate 0.1.0 · Profile: standard",
      "MANDATE_GEN_DATE", "rule ST7 warns", "tenet T7", "the roster", "a slice", "the brief", "a gate", "a seeded defect", "the pre-flight check",
      "the single source of truth", "the orchestrator", "one review lane each", "the Standard profile", "standard error", "Tier: B", "model tier A"])
      expect(RETIRED.filter((r) => r.re.test(s)).map((r) => r.name)).toEqual([]);
  });
  test("an exempt plain-English phrase does not shield a lookalike that only shares its first letters", () => {
    const last = RETIRED[RETIRED.length - 1].re;
    expect([`the ${S} settles it`, `the ${S} filesystem`, `the ${S} tooling`].map((x) => last.test(x))).toEqual([true, true, true]);
    expect([`the ${S} set`, `the ${S} files`, `the ${S} tool`].map((x) => last.test(x))).toEqual([false, false, false]);
  });
  test("accepted decision records and their index rows are exempt; a proposed record is not", () => {
    const rec = (status: string) => `---\nstatus: ${status}\ndate: 2026-11-22\n---\n# Keep ${ST}.md\n`;
    expect(retiredHits("docs/decisions/0002-x.md", rec("accepted"))).toEqual([]);
    expect(retiredHits("docs/decisions/0009-x.md", rec("proposed"))).toHaveLength(1);
    const idx = `<!-- gen-decision-index -->\n| No. | Title | Status | Date |\n| 0002 | ${ST}.md | accepted | 2026-11-22 |\n| 0009 | ${ST}.md | proposed | 2026-11-23 |\n\nRun ${S}-check.\n`;
    expect(retiredHits("docs/README.md", idx)).toEqual([`docs/README.md:4: ${RETIRED[0].name}`, `docs/README.md:6: ${RETIRED[1].name}`]);
  });
});

describe("the repository", () => {
  test("no tracked file holds a retired name outside the exemptions", () => {
    const hits: string[] = [];
    for (const f of tracked()) {
      let text: string;
      try { text = readFileSync(join(root, f), "utf8"); } catch { continue; } // a dangling fixture symlink
      if (text.includes("\0")) continue;
      hits.push(...retiredHits(f, text));
    }
    expect(hits).toEqual([]);
  });
});
