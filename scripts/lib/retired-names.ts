// Retired names (decision 0007): a name that code depended on before Mandate was described as a harness, or a retired
// synonym of a glossary term (FOUNDATIONS.md §2). The one list, read by scripts/retired-names.test.ts and by the
// per-row count of the slice that made it. Matching ignores case, treats any run of whitespace (a line break
// included) as one space, and takes plurals. Exempt: accepted decision records under docs/decisions/ (status read from
// the frontmatter only) and the rows of a generated decision index that quote their titles.
// A phrase is written as its words, joined at run time, and a one-word name from two fragments, so that this file
// holds none of the names it lists. Retired synonyms that are ordinary words cannot be listed: "agent" (a role),
// "task" (a slice), "user" (the owner), "concern" (a review lane) and a bare "cell" (a stamp).
// Only file contents are read; a retired name in a file name is not checked.

const S = "stan" + "dard", Ti = "ti" + "er", Ca = "ca" + "st", Pl = "pla" + "nt", La = "la" + "ne";
/** A phrase's words as a pattern: one space between words (the text is normalised first), an optional plural. */
const ph = (...w: string[]) => w.join(" ") + "s?";
/** A phrase's words as plain text, for samples. */
export const words = (...w: string[]) => w.join(" ");

export type Row = { section: string; name: string; re: RegExp; sample: string };
const row = (section: string, name: string, src: string, sample: string): Row =>
  ({ section, name, re: new RegExp(src, "gi"), sample });

/** One row per retired name: its terms.md section, what it was, a pattern, and a sample the pattern must find. */
export const RETIRED: Row[] = [
  row("2", `${S}.md (now HARNESS.md)`, `\\b${S}\\.md\\b`, `see ${S.toUpperCase()}.md §3`),
  row("2", `${S}-check or ${S} check (now mandate-check)`, `\\b${S}[ -]checks?\\b`, `bun ${S}-check.ts`),
  row("2", `.${S}/ (now .mandate/)`, `(?<!\\.\\.)\\.${S}\\b`, `copy .${S}/ by hand`),
  row("2", `the ${S}: header key (now mandate:)`, `<!-- ?${S}:`, `<!-- ${S}: 0.1.0 -->`),
  row("2", `the ${S}: declaration (now Harness:)`, `\\b${S}: ?mandate\\b`, `${S}: mandate 0.1.0`),
  row("2", `${S}_ variables (now MANDATE_)`, `\\b_?_?${S}_[a-z]`, `${S.toUpperCase()}_GEN_DATE`),
  row("2", `adopt-${S} (now adopt-mandate)`, `\\badopt-${S}\\b`, `001-adopt-${S}`),
  row("2", `${Ti}: key or value (now profile:)`, `\\b${Ti}: ?<?(minimal|${S}|full)\\b`, `${Ti}: full`),
  row("2", `--${Ti} (now --profile)`, `--${Ti}\\b`, `--${Ti} minimal`),
  row("2", `repository ${Ti} (now profile)`, `\\b(repository|minimal|${S}|full)[ -]${Ti}s?\\b`, words("the", "repository", Ti)),
  row("2", "State rule ids (now ST1 to ST7)", `((rules?|lint|check) t[1-7]\\b|\\bt1[–-]t7\\b|"t[1-7]"|\\bt[1-7]: "§)`, words("rule", "T" + "7", "warns")),
  row("2", `${Ca} (now roster)`, `\\b${Ca}s?\\b`, words("feature", Ca + "s")),
  row("3", words("unit", "of", "work", "(now slice)"), `\\b${words("unit", "of", "work").replace("unit", "units?")}\\b`, words("a", "unit", "of", "work")),
  row("3", words("task", "brief", "(now brief)"), `\\btask[ -]${ph("brief")}\\b`, words("the", "task", "brief")),
  row("3", words("dispatch", "prompt", "(now brief)"), `\\b${ph("dispatch", "prompt")}\\b`, words("the", "dispatch", "prompt")),
  row("3", words("verification", "command", "without", "full", "(now gate)"), `(?<!full[ -])\\b${ph("verification", "command")}\\b`, words("the", "verification", "command")),
  row("3", words("evidence", "cell", "(now stamp)"), `\\b${ph("evidence", "cell")}\\b`, words("an", "evidence", "cell")),
  // Narrowed by decision 0008: the verb beside "fault" is plain English again (the approved opening uses it); where it
  // names a defect or a bug (hyphenated, up to two words between, or after it, as in "the defect we ..."), it is still
  // a synonym of the glossary's seeded defect. The bare form, which is also a noun ("the power ..."), counts only with
  // "defect" or "bug" next to it or after a determiner. These are the forms the test lists, not every rewording.
  row("3", `${Pl}ed defect or bug (now seeded defect)`, `\\b${Pl}s?[ -]((a|an|the|its|one|two|three|some|each|\\d+) (\\w+ )?)?(defect|bug)s?\\b|\\b${Pl}(ed|ing)[ -](\\w+ ){0,2}(defect|bug)s?\\b|\\b(defect|bug)s? ((is|are|was|were|been|being|we|they|you) )?${Pl}ed\\b`, `${Pl} a defect`),
  row("3", words("pre-flight", "review", "(now pre-flight check)"), "\\b" + words("pre-flight", "review"), words("the", "pre-flight", "review")),
  row("3", words("one", "home", "(now single source of truth)"), `\\bone[ -]homes?\\b`, words("one", "home")),
  row("3", words("main", "session", "or", "main", "agent", "session", "(now orchestrator)"), `\\b${words("main", "(agent )?" + "session")}s?\\b`, words("the", "main", "session")),
  row("3", `bare ${La} (now review ${La})`, `(?<!review[ -])\\b${La}s?\\b`, words("one", La, "each")),
  // Every form is caught except the verb reading of the spaced plural before "every" or "each": "the full
  // verification gates every merge" passes.
  row("3", words("full-verification", "gate", "(now full verification command)"),
    `\\bfull-verification gates?\\b|\\bfull verification gate\\b(?!s)|\\bfull verification gates\\b(?! (every|each)\\b)`,
    words("the", "full-verification", "gate")),
  row("3", words("lead", "agent", "(now orchestrator; Claude Code says main conversation)"), `\\blead[ -]agents?\\b`, words("the", "lead", "agent")),
  row("3", words("the", "git", "hook", "(now block-dangerous-git)"), `\\b(the|our|this|[\\w-]+['’]s) ${ph("git", "hook")}\\b`, words("the", "git", "hook")),
  row("3", words("the", "Stop", "hook's", "session-end", "wording", "(now the agent finishing its response)"),
    `\\b(session ${words("tries", "to", "end")}|${words("when", "the", "session", "ends")}|(refus(es|ed|ing)|attempts?|attempting) (ending|to end) the session)\\b`,
    words("refuses", "ending", "the", "session")),
  row("3", words("Names", "used", "in", "this", "document", "(now the glossary)"), `\\b${words("names", "used", "in", "this", "document")}\\b`, words("Names", "used", "in", "this", "document")),
  row("1", `the, this, our or a written ${S}, as a name for Mandate`,
    `\\b(the|this|our|a written) ${S}(['’]?s)?\\b(?! (profile|and full|files|set|repositories|error|output|input|library|tool)\\b)`, `the ${S}'s rules`),
];

/** An accepted decision record: directly under the repository's docs/decisions/, status accepted in its frontmatter. */
export function acceptedRecord(path: string, text: string): boolean {
  if (!/^docs\/decisions\/\d{4}-[^/]+\.md$/.test(path)) return false;
  const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  return !!fm && /^status:[ \t]*accepted[ \t]*$/m.test(fm[1]);
}

/** The text with every whitespace run made one space, and for each kept character the line it came from. */
export function normalise(text: string): { flat: string; line: number[] } {
  let flat = "", ln = 1, gap = false;
  const line: number[] = [];
  for (const ch of text) {
    if (/\s/.test(ch)) { if (!gap) { flat += " "; line.push(ln); gap = true; } }
    else { flat += ch; line.push(ln); gap = false; }
    if (ch === "\n") ln++;
  }
  return { flat, line };
}

/** "path:line: name" for every retired name in one file's text. */
export function retiredHits(path: string, text: string): string[] {
  if (acceptedRecord(path, text)) return [];
  // Blank the decision-index rows that quote an accepted record's title, keeping the line count.
  let inIndex = false;
  const kept = text.split("\n").map((l) => {
    if (/<!-- gen-decision-index -->/.test(l)) inIndex = true;
    else if (inIndex && !l.startsWith("|")) inIndex = false;
    return inIndex && /^\| \d{4} \|.*\| accepted \|/.test(l) ? "" : l;
  }).join("\n");
  const { flat, line } = normalise(kept);
  const out: string[] = [];
  for (const r of RETIRED) {
    r.re.lastIndex = 0;
    for (const m of flat.matchAll(r.re)) {
      const at = m.index + (m[0].length - m[0].trimStart().length);
      out.push(`${path}:${line[Math.min(at, line.length - 1)]}: ${r.name}`);
    }
  }
  return out;
}
