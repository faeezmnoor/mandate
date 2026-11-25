// Rule H10: a template placeholder left unfilled (HARNESS.md §11). A token counts only when its exact text is one a
// template holds (scripts/lib/template-tokens.ts, generated from templates/ by scripts/gen-template-tokens.ts), so
// prose that only looks like a placeholder (HTML in a design document, `<sha>` in a note) never counts.
import { Project, readDeclaration } from "./common";
import { frozen } from "./placeholders";
import { TEMPLATE_TOKENS } from "./template-tokens";

/** WHATWG HTML element names, with svg and math: a token whose first word is one of them is never a placeholder. */
export const ELEMENTS = new Set(("a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col " +
  "colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head " +
  "header hgroup hr html i iframe img input ins kbd label legend li link main map mark math menu meta meter nav noscript object ol " +
  "optgroup option output p picture pre progress q rp rt ruby s samp script search section select slot small source span strong " +
  "style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr").split(" "));
const AUTOLINK = /^(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*|[^\s@<>]+@[^\s@<>]+)$/;
const TOKEN = /<[A-Za-z0-9][^<>`\n]{0,199}>/g;
const WHOLE = /^<[A-Za-z0-9][^<>`\n]{0,199}>$/;
export type Hit = { line: number; token: string };
export type Opts = { elements?: boolean };
const blank = (s: string) => s.replace(/[^\n]/g, " ");
/** A token as the lint table shows it: in backticks, a `|` shown as `/` so the row keeps its columns. */
const show = (tok: string) => "`" + tok.replace(/\|/g, "/") + "`";

/** Whether the token `<X>` can be a placeholder on its own: not an element, not holding `=`, not ending in `/`, not an autolink. */
export function counts(tok: string, o: Opts = {}): boolean {
  const x = tok.slice(1, -1);
  if (x.includes("=") || x.endsWith("/")) return false;
  if (AUTOLINK.test(x)) return false;
  if (o.elements !== false && ELEMENTS.has(x.split(/\s/)[0].toLowerCase())) return false;
  return true;
}

/** The text with frontmatter, fenced blocks and HTML comments blanked, then its code spans taken out (blanked in `bare`),
 *  then link destinations blanked; line breaks kept, so offsets still give lines. */
function split(text: string): { bare: string; spans: { at: number; inner: string }[] } {
  let t = text.replace(/\r\n?/g, "\n");
  const fm = /^---\n[\s\S]*?\n---(?:\n|$)/.exec(t);
  if (fm) t = blank(fm[0]) + t.slice(fm[0].length);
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
  t = lines.join("\n").replace(/<!--[\s\S]*?-->/g, blank);
  const spans: { at: number; inner: string }[] = [];
  let out = "", i = 0;
  while (i < t.length) {
    if (t[i] === "\\" && t[i + 1] === "`") { out += "  "; i += 2; continue; }
    if (t[i] !== "`") { out += t[i++]; continue; }
    let n = 0; while (t[i + n] === "`") n++;
    const run = "`".repeat(n);
    let j = i + n, end = -1;
    while (j < t.length) {
      const k = t.indexOf(run, j); if (k < 0) break;
      if (/\n[ \t]*\n/.test(t.slice(i + n, k))) break;
      if (t[k + n] === "`") { j = k + n; while (t[j] === "`") j++; continue; }
      end = k; break;
    }
    if (end < 0) { out += run; i += n; continue; }
    spans.push({ at: i, inner: t.slice(i + n, end) });
    out += blank(t.slice(i, end + n)); i = end + n;
  }
  const bare = out.replace(/\]\((<[^<>\n]*>|[^\s()<][^\s()]*(?:\([^\s()]*\)[^\s()]*)*)(?=[ \t]*\n?[ \t]*\)|\s+(?:"[^"]*"|'[^']*'|\([^()]*\))\s*\))/g,
    (_, d: string) => "](" + blank(d));
  return { bare, spans };
}

/** Every token H10's scan counts in a text, before the vocabulary: a code span whose whole text is one token, and each
 *  token in prose that no `/` touches and no `-` or `.` joins to another token. */
export function scan(text: string, o: Opts = {}): Hit[] {
  const { bare, spans } = split(text), out: { at: number; token: string }[] = [];
  for (const s of spans) {
    const inner = /^ .*[^ ].* $/s.test(s.inner) ? s.inner.slice(1, -1) : s.inner, whole = inner.trim() === inner ? inner : "";
    if (WHOLE.test(whole)) { if (counts(whole, o)) out.push({ at: s.at, token: whole }); }
  }
  for (const m of bare.matchAll(TOKEN)) {
    const at = m.index!, end = at + m[0].length, before = bare.slice(Math.max(0, at - 2), at), after = bare.slice(end, end + 2);
    if (after[0] === "/" || before.endsWith("/")) continue;
    if (/^[-.]</.test(after) || />[-.]$/.test(before)) continue;
    if (counts(m[0], o)) out.push({ at, token: m[0] });
  }
  return out.sort((a, b) => a.at - b.at).map((h) => ({ line: text.slice(0, h.at).split("\n").length, token: h.token }));
}

const ROOTS = ["AGENTS.md", "CLAUDE.md", "STATE.md", "README.md", "DESIGN.md", "docs/README.md", "docs/OWNER-QUEUE.md", "docs/roadmap.md",
  "docs/workflow.md", "docs/inbox.md", "docs/lessons.md", "docs/architecture/overview.md"];
/** The files H10 reads: the canonical documents, a proposed decision record, and the brief of an open slice; never a path
 *  with a segment starting `_`, records or the archive. A closed slice and an accepted record are frozen (caller). */
export function readable(rel: string, text: string): boolean {
  if (rel.split("/").some((s) => s.startsWith("_"))) return false;
  if (/^docs\/(records|_archive)\//.test(rel)) return false;
  if (ROOTS.includes(rel) || /^docs\/(product|design)\/[^/]+\.md$/.test(rel)) return true;
  if (/^docs\/decisions\/\d+-[^/]*\.md$/.test(rel)) return /^status:\s*proposed\s*$/m.test(/^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "");
  return /^docs\/slices\/[^/]+\/brief\.md$/.test(rel);
}

/** Lines of the section under the first heading that matches `head`, up to the next `## ` heading (1-based). */
function zone(text: string, head: RegExp): Set<number> {
  const lines = text.split("\n"), at = lines.findIndex((l) => head.test(l)), out = new Set<number>();
  if (at < 0) return out;
  for (let i = at + 1; i < lines.length && !/^## /.test(lines[i]); i++) out.add(i + 1);
  return out;
}
const ZONES: Record<string, [RegExp, string]> = {
  "AGENTS.md": [/^## 2\. /, "AGENTS.md section 2, where every agent finds the commands"],
  "STATE.md": [/^## Now\b/, "STATE.md's Now section, which every agent reads first"],
};

/** H10: one WARN per file at its first unfilled placeholder; at Standard and Full, once docs/records/slices/ holds a
 *  tracked file, one FAIL per line for a placeholder in AGENTS.md section 2 or STATE.md's Now section. */
export function unfilled(p: Project) {
  const profile = readDeclaration(p).profile, t = p.tracked();
  const failArm = (profile === "standard" || profile === "full") && !!t && [...t].some((f) => f.startsWith("docs/records/slices/"));
  const files = [...ROOTS.filter((f) => p.seen(f)), ...["docs/product", "docs/design", "docs/decisions", "docs/slices"].flatMap((d) => p.walk(d))];
  for (const rel of [...new Set(files)]) {
    const text = p.read(rel);
    if (!readable(rel, text) || frozen(p.root, rel, text)) continue;
    const hits: Hit[] = [];
    for (const h of scan(text)) {
      if (!TEMPLATE_TOKENS.has(h.token)) continue;
      hits.push(h);
    }
    const z = failArm && ZONES[rel] ? zone(text, ZONES[rel][0]) : new Set<number>();
    const failing = hits.filter((h) => z.has(h.line)), rest = hits.filter((h) => !z.has(h.line));
    for (const line of [...new Set(failing.map((h) => h.line))])
      p.add(rel, line, "H10", "FAIL", `template placeholder ${show(failing.find((h) => h.line === line)!.token)} left unfilled in ${ZONES[rel][1]}; fill it`);
    if (rest.length) p.add(rel, rest[0].line, "H10", "WARN", `${rest.length} unfilled template placeholder${rest.length > 1 ? "s" : ""}, first ${show(rest[0].token)}; replace each with this project's own text, or delete the line`);
  }
}
