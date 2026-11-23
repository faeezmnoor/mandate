// Placeholders that vanish when rendered: in CommonMark and GitHub's Markdown, text such as <id> outside a code span,
// a fenced block or an HTML comment is read as an HTML tag, and GitHub's sanitiser drops a tag it does not allow, so a
// reader sees "docs/slices/-/". These helpers find every such token and name its line.
// Run as a script: bun scripts/lib/placeholders.ts <dir> walks <dir> for Markdown files (the scaffold's output) and
// exits 1 on any hit.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

/** Tags the documents use on purpose and a reader should see rendered. None occurs today (searched 2026-11-23: no
 *  details, summary, br, sub, kbd, img or other tag outside code); add a name here only when a document uses it. */
export const ALLOWED_TAGS = new Set<string>();

/** Titles left as they are: a code span would change a title, and the scaffold fills <project> and, in the first
 *  brief, <id> and <slug> by plain replacement. Each is a whole heading line; any other heading is checked. */
export const LEFT_TITLES = new Set([
  ...["brief", "gate ledger", "notes", "plan", "spec", "tasks"].map((k) => `# <id> · <slug> — ${k}`),
  "# <epic-id> · <slug> — epic", "# <id> · adopt-mandate — gate ledger", "# <Project name>", "# <Project> design",
  "# AGENTS.md — <project>", "# STATE — <project>", "# Runbook — <operation>",
  ...["Owner queue", "Documents", "Architecture", "Brand", "Components", "UX writing", "Words", "Inbox", "Lessons",
    "Product brief", "Flows", "Roadmap", "Workflow"].map((k) => `# ${k} — <project>`),
  "## <Component>", "## Core job 1: <name>", "### F-03 · <Object lifecycle>", "# Archive index — <project>",
  "# Improve report — YYYY-MM (copy to docs/records/improve/<date>.md; under 300 words)",
  "# State detail — YYYY-MM (docs/records/state-detail-<yyyy-mm>.md; created the first time a STATE.md budget pushes detail out)",
]);

// CommonMark 0.31 §6.6 raw HTML: an open tag (name, attributes, optional "/") or a closing tag.
const ATTR = String.raw`(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*(?:\s*=\s*(?:[^\s"'=<>\x60]+|'[^']*'|"[^"]*"))?)`;
const TAG = new RegExp(String.raw`<(/?)([A-Za-z][A-Za-z0-9-]*)(?:${ATTR}*\s*/?|\s*)>`, "g");
// CommonMark §6.5 autolinks: a URI (scheme of 2 to 32 characters, a colon, no space or angle bracket) or an e-mail address.
const AUTOLINK = /^<(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*|[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*)>/;

export type Hit = { line: number; token: string };

/** Blank a range of text with spaces, keeping newlines so line numbers still hold. */
const blank = (s: string) => s.replace(/[^\n]/g, " ");

/** The text a renderer reads as Markdown: frontmatter, fenced blocks, HTML comments, code spans and link destinations
 *  blanked out. */
export function prose(text: string): string {
  let t = text.replace(/\r\n?/g, "\n");
  // Frontmatter: Claude Code reads it, and GitHub shows it as an escaped table, so a placeholder there is never dropped.
  const fm = /^---\n[\s\S]*?\n---(?:\n|$)/.exec(t);
  if (fm) t = blank(fm[0]) + t.slice(fm[0].length);
  // Fenced code blocks (``` or ~~~, any indentation, as inside a list item); an unclosed fence runs to the end.
  const lines = t.split("\n");
  let fence: { ch: string; n: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*(?:>\s*)*(`{3,}|~{3,})/.exec(lines[i]);
    if (fence) {
      const close = m && m[1][0] === fence.ch && m[1].length >= fence.n && lines[i].trim().replace(/^(>\s*)*/, "").replace(/[`~]+/, "").trim() === "";
      lines[i] = blank(lines[i]);
      if (close) fence = null;
    } else if (m && !(m[1][0] === "`" && lines[i].slice(m.index + m[0].length).includes("`"))) {
      fence = { ch: m[1][0], n: m[1].length };
      lines[i] = blank(lines[i]);
    }
  }
  t = lines.join("\n");
  // HTML comments, across lines.
  t = t.replace(/<!--[\s\S]*?-->/g, blank);
  // Code spans: a run of n backticks closed by the next run of exactly n, within one paragraph (no blank line between).
  let out = "", i = 0;
  while (i < t.length) {
    if (t[i] === "\\" && t[i + 1] === "`") { out += "  "; i += 2; continue; }
    if (t[i] !== "`") { out += t[i++]; continue; }
    let n = 0; while (t[i + n] === "`") n++;
    const run = "`".repeat(n);
    let j = i + n, end = -1;
    while (j < t.length) {
      const k = t.indexOf(run, j); if (k < 0) break;
      const para = t.slice(i + n, k);
      if (/\n[ \t]*\n/.test(para)) break;
      if (t[k + n] === "`") { j = k + n; while (t[j] === "`") j++; continue; }
      end = k; break;
    }
    if (end < 0) { out += run; i += n; continue; }
    out += blank(t.slice(i, end + n)); i = end + n;
  }
  // Inline link destinations, plain or in angle brackets: a renderer reads them as a URL, never as HTML.
  return out.replace(/\]\((<[^<>\n]*>|[^\s()<][^\s()]*(?:\([^\s()]*\)[^\s()]*)*)/g, (_, d: string) => "](" + blank(d));
}

/** Every token a renderer would read as an HTML tag and drop: not escaped, not an autolink, not an allowed tag. */
export function tagHits(text: string): Hit[] {
  const t = prose(text), hits: Hit[] = [];
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  for (const m of t.matchAll(TAG)) {
    const at = m.index!;
    let bs = 0; while (t[at - 1 - bs] === "\\") bs++;
    if (bs % 2 === 1) continue; // \<id> is a literal "<"
    if (AUTOLINK.test(t.slice(at))) continue;
    if (ALLOWED_TAGS.has(m[2].toLowerCase())) continue;
    const line = t.slice(0, at).split("\n").length;
    if (LEFT_TITLES.has(raw[line - 1].trimEnd())) continue;
    hits.push({ line, token: m[0] });
  }
  return hits;
}

/** A record that may not be edited: a decision record whose frontmatter status is accepted, superseded, deprecated or
 *  rejected (an accepted record is superseded, never edited), or a file in a slice folder whose brief.md says
 *  "Status: CLOSED" (a closed slice's records, such as the worked example's, whose stamps are never edited). */
export function frozen(root: string, file: string, text: string): boolean {
  const fm = /^---\n([\s\S]*?)\n---/.exec(text.replace(/\r\n?/g, "\n"));
  if (fm && /^status:\s*(accepted|superseded|deprecated|rejected)\b/m.test(fm[1])) return true;
  const brief = join(root, dirname(file), "brief.md");
  return existsSync(brief) && /^Status: CLOSED\b/m.test(readFileSync(brief, "utf8"));
}

/** Hits in each file, as "path:line: token"; frozen records are skipped and listed apart with their count. */
export function scan(root: string, files: string[]): { hits: string[]; exempt: string[] } {
  const hits: string[] = [], exempt: string[] = [];
  for (const f of files) {
    const text = readFileSync(join(root, f), "utf8");
    const h = tagHits(text);
    if (frozen(root, f, text)) { if (h.length) exempt.push(`${f} (${h.length})`); continue; }
    for (const x of h) hits.push(`${f}:${x.line}: ${x.token}`);
  }
  return { hits, exempt };
}

/** Every Markdown file under a folder that is not a repository (the scaffold's output). */
export function walkMarkdown(root: string, dir = ""): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(root, dir))) {
    if (e === "node_modules" || e === ".git") continue;
    const rel = dir ? join(dir, e) : e;
    if (statSync(join(root, rel)).isDirectory()) out.push(...walkMarkdown(root, rel));
    else if (rel.endsWith(".md")) out.push(relative(root, join(root, rel)));
  }
  return out.sort();
}

if (import.meta.main) {
  const dir = process.argv[2];
  if (!dir || !existsSync(dir)) { console.error("usage: bun scripts/lib/placeholders.ts <dir> (an existing folder)"); process.exit(2); }
  const files = walkMarkdown(dir), { hits, exempt } = scan(dir, files);
  for (const h of hits) console.log(h);
  if (exempt.length) console.log(`exempt (frozen records): ${exempt.join(", ")}`);
  console.log(`${files.length} Markdown files, ${hits.length} placeholders a renderer would drop`);
  process.exit(hits.length ? 1 : 0);
}
