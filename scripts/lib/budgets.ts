import { statSync } from "node:fs";
import { Project } from "./common";
import { git } from "./git";

// Whole-file budgets: STANDARD.md §3 table and §7–§9 (slice files, epic).
const FILE_BUDGETS: [RegExp, number][] = [
  [/^AGENTS\.md$/, 150], [/^CLAUDE\.md$/, 20], [/^STATE\.md$/, 80], [/^DESIGN\.md$/, 200],
  [/^docs\/README\.md$/, 100], [/^docs\/OWNER-QUEUE\.md$/, 80], [/^docs\/roadmap\.md$/, 30], [/^docs\/workflow\.md$/, 120],
  [/^docs\/product\/brief\.md$/, 200], [/^docs\/architecture\/overview\.md$/, 300], [/^docs\/decisions\/\d{4}-.*\.md$/, 80],
  [/^docs\/design\/ux-writing\.md$/, 150],
  [/^docs\/slices\/[^_][^/]*\/brief\.md$/, 200], [/^docs\/slices\/[^_][^/]*\/spec\.md$/, 300], [/^docs\/slices\/[^_][^/]*\/plan\.md$/, 200],
  [/^docs\/slices\/[^_][^/]*\/tasks\.md$/, 150], [/^docs\/slices\/[^_][^/]*\/epic\.md$/, 150],
];
/** B8 and B9 fail on and after this date and warn before it (an owner's ruling). */
export const READ_FIRST_FAIL_FROM = "2026-12-14";
const AGENTS_SECTIONS: Record<string, number> = { "1": 5, "2": 15, "3": 8, "4": 15, "5": 10, "6": 25, "7": 10, "8": 15 };
const STATE_SECTIONS: Record<string, number> = { now: 15, next: 10, blocked: 10, "direction in force": 10, "owner items": 15, measurements: 10 };
const BRIEF_SECTIONS: Record<string, number> = { "who it is for": 20, "the job and the promise": 20, "how it earns its keep": 15, "non-goals": 20,
  constraints: 20, "success measures": 15, "bets in force": 20, glossary: 30 };
const OVERVIEW_SECTIONS: Record<string, number> = { "what it is": 10, "system context": 30, containers: 50, "key runtime flows": 60, data: 20,
  "cross-cutting": 50, "environments and deploy path": 30, "constraints and debts": 30, "code map": 5 };

/** Non-blank lines under each `## ` heading (sub-headings and fenced code included), keyed by `key(heading)`. A `#` line inside a fence is not a heading.
 *  A fence marker is at most three spaces indented. A fence that never closes is treated as closed at the next `## ` heading and reported in `unclosed`. */
function sections(text: string, key: (h: string) => string | null) {
  const out: { key: string; line: number; n: number }[] = [];
  const unclosed: number[] = [];
  const lines = text.split("\n");
  let cur: (typeof out)[number] | null = null;
  let fence: string | null = null;
  let broken = false;
  lines.forEach((l, i) => {
    const f = l.match(/^ {0,3}(```|~~~)/)?.[1];
    if (fence !== null && broken && /^## /.test(l)) fence = null;
    else if (f && (fence === null || fence === f)) {
      if (fence) fence = null;
      else {
        fence = f;
        broken = !lines.slice(i + 1).some((x) => new RegExp(`^ {0,3}${f}`).test(x));
        if (broken) unclosed.push(i + 1);
      }
    }
    if (fence === null && !f && /^#{1,2} /.test(l)) { const k = /^## /.test(l) ? key(l.slice(3).trim()) : null; cur = k ? { key: k, line: i + 1, n: 0 } : null; if (cur) out.push(cur); }
    else if (cur && l.trim()) cur.n++;
  });
  return { out, unclosed };
}

function checkSections(p: Project, file: string, rule: string, budgets: Record<string, number>, key: (h: string) => string | null) {
  const { out, unclosed } = sections(p.read(file), key);
  for (const line of unclosed) p.add(file, line, "B7", "WARN", "unclosed code fence; section budgets read it as closed at the next ## heading");
  for (const s of out)
    if (s.n > budgets[s.key]) p.add(file, s.line, rule, "FAIL", `section "${s.key}" has ${s.n} lines, budget ${budgets[s.key]}`);
}
const byPrefix = (b: Record<string, number>) => (h: string) => Object.keys(b).find((k) => h.toLowerCase().startsWith(k)) ?? null;

/** `chainClock` dates B8 and B9 when the project has no git history; tests inject it. */
export function budgets(p: Project, chainClock: () => Date = () => new Date()) {
  for (const f of ["AGENTS.md", "CLAUDE.md", "STATE.md", "DESIGN.md", ...p.walk("docs").filter((x) => x.endsWith(".md"))]) {
    const hit = FILE_BUDGETS.find(([re]) => re.test(f));
    if (hit && p.lines(f) > hit[1]) p.add(f, hit[1] + 1, "B1", "FAIL", `${p.lines(f)} lines, budget ${hit[1]}`);
  }

  if (p.exists("AGENTS.md")) {
    checkSections(p, "AGENTS.md", "B2", AGENTS_SECTIONS, (h) => h.match(/^(\d)\./)?.[1] ?? null);
    const head = p.read("AGENTS.md").split("\n").slice(1).findIndex((l) => l.startsWith("## "));
    const hdr = p.read("AGENTS.md").split("\n").slice(1, head < 0 ? undefined : head + 1).filter((l) => l.trim()).length;
    if (hdr > 3) p.add("AGENTS.md", 2, "B2", "FAIL", `header comment has ${hdr} lines, budget 3`);
  }
  checkSections(p, "STATE.md", "B3", STATE_SECTIONS, byPrefix(STATE_SECTIONS));
  checkSections(p, "docs/product/brief.md", "B6", BRIEF_SECTIONS, byPrefix(BRIEF_SECTIONS));
  checkSections(p, "docs/architecture/overview.md", "B6", OVERVIEW_SECTIONS, byPrefix(OVERVIEW_SECTIONS));

  // Unscoped rules (no `paths:` in a leading frontmatter block) load at launch: at most 50 lines together (§6).
  const unscoped = p.walk(".claude/rules").filter((f) => f.endsWith(".md") && !f.endsWith("README.md"))
    .filter((f) => !/^paths:/m.test(p.read(f).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? ""));
  const ruleLines = unscoped.reduce((n, f) => n + p.lines(f), 0);
  if (ruleLines > 50) p.add(".claude/rules", 1, "B4", "FAIL", `unscoped rules total ${ruleLines} lines, budget 50`);

  // Read-first chain (§3): AGENTS.md, CLAUDE.md, STATE.md, docs/README.md, current slice brief, plus launch-loaded rules; 600 inclusive.
  const slice = currentSlice(p);
  const chainFiles = ["AGENTS.md", "CLAUDE.md", "STATE.md", "docs/README.md", ...(slice ? [slice] : []), ...unscoped];
  const chain = chainFiles.filter((f) => !unscoped.includes(f)).reduce((n, f) => n + p.lines(f), ruleLines);
  if (chain > 600) p.add("AGENTS.md", 1, "B5", "FAIL", `read-first chain is ${chain} lines, budget 600${slice ? ` (current slice ${slice.split("/")[2]})` : ""}`);

  // A line budget is gamed by long lines: B8 bounds the line, B9 the words. WARN before 2026-12-14, FAIL from it;
  // the date is HEAD's commit date, else the clock, as ST7 reads it.
  const chainAsOf = git(p)?.headDate() ?? chainClock().toISOString().slice(0, 10);
  const chainLevel = chainAsOf >= READ_FIRST_FAIL_FROM ? "FAIL" : "WARN";
  const chainWhen = chainLevel === "WARN" ? `; it fails from ${READ_FIRST_FAIL_FROM}` : "";
  let words = 0;
  for (const f of chainFiles.filter((x) => p.exists(x))) {
    const text = p.read(f);
    words += text.split(/\s+/).filter(Boolean).length;
    text.split("\n").forEach((l, i) => { const n = [...l].length; if (n > 600) p.add(f, i + 1, "B8", chainLevel, `line of ${n} characters in a read-first file, budget 600${chainWhen}`); });
  }
  if (words > 6000) p.add("AGENTS.md", 1, "B9", chainLevel, `read-first chain is ${words} words, budget 6,000${chainWhen}`);
}

/** The open slice's brief.md: the folder under docs/slices/ (not `_`-prefixed) with brief.md and the newest folder mtime; a larger numeric prefix, then the name, breaks ties. */
export function currentSlice(p: Project): string | null {
  const dirs = p.walk("docs/slices").map((f) => f.split("/")[2]).filter((d, i, a) => !d.startsWith("_") && a.indexOf(d) === i)
    .filter((d) => p.exists(`docs/slices/${d}/brief.md`));
  const m = (d: string) => statSync(p.path(`docs/slices/${d}`)).mtimeMs;
  const num = (d: string) => parseInt(d.match(/^\d+/)?.[0] ?? "-1", 10);
  dirs.sort((a, b) => m(b) - m(a) || num(b) - num(a) || (a < b ? 1 : -1));
  return dirs[0] ? `docs/slices/${dirs[0]}/brief.md` : null;
}
