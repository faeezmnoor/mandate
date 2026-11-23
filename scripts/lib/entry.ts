import { Project, inert } from "./common";
import { exampleDirs, inExample } from "./declared";

const MANIFESTS = ["package.json", "pyproject.toml", "Cargo.toml"];
const SKIP_DIRS = new Set(["node_modules", "fixtures", "templates", "dist", "build", "vendor"]);
const CLAUDE_ONLY: [RegExp, string][] = [
  [/(?<![\w\/.\-])\/[a-z][a-z0-9-]*(?![\w\/.\-])/, "a slash command"], [/\bhooks?\b(?!\/)/i, "hook"],
  [/\b(Opus|Sonnet|Haiku)\b/, "a Claude model name"], [/\bsubagents?\b/i, "subagent"],
];

/** Section bodies keyed by the number in `## N. title`; a line inside a code fence is not a heading. Comment-only lines do not count as content. */
function numbered(text: string) {
  const out: { n: string; line: number; body: number }[] = [];
  let fence = false;
  text.split("\n").forEach((l, i) => {
    if (/^ {0,3}(```|~~~)/.test(l)) fence = !fence;
    const h = !fence && l.match(/^## (\d+)\./);
    if (h) out.push({ n: h[1], line: i + 1, body: 0 });
    else if (!fence && /^## /.test(l)) out.push({ n: "", line: i + 1, body: 0 });
    else if (out.length && l.trim() && !/^<!--.*-->$/.test(l.trim())) out[out.length - 1].body++;
  });
  return out;
}

/** Entry file group, HARNESS.md §5 and §11: E1 headings, E2 non-empty sections, E3 Claude-only terms, E4 CLAUDE.md, E5 nested files, E6 one full verification command. */
export function entry(p: Project) {
  if (p.exists("AGENTS.md")) {
    const text = p.read("AGENTS.md"), secs = numbered(text);
    const got = secs.filter((s) => s.n).map((s) => s.n).join(",");
    if (got !== "1,2,3,4,5,6,7,8") p.add("AGENTS.md", 1, "E1", "FAIL", `numbered ## headings must be 1 to 8 in order (got ${got || "none"})`);
    for (const s of secs) if (["2", "3", "4", "7"].includes(s.n) && s.body === 0) p.add("AGENTS.md", s.line, "E2", "FAIL", `section ${s.n} is empty`);
    const lines = text.split("\n");
    lines.forEach((l, i) => {
      const hit = CLAUDE_ONLY.find(([re]) => re.test(l));
      if (hit) p.add("AGENTS.md", i + 1, "E3", "FAIL", `Claude-only term (${hit[1]}); move it to CLAUDE.md or .claude/rules/`);
    });
    const at = lines.findIndex((l) => /^- Full verification/.test(l));
    if (at < 0) p.add("AGENTS.md", 1, "E6", "FAIL", 'section 2 has no "Full verification" line');
    else {
      const n = (lines[at].match(/`[^`]+`/g) ?? []).length;
      if (n !== 1) p.add("AGENTS.md", at + 1, "E6", "FAIL", `"Full verification" line must hold exactly one backtick-quoted command (found ${n})`);
    }
  }
  if (p.exists("CLAUDE.md") && p.read("CLAUDE.md").split("\n")[0].trim() !== "@AGENTS.md")
    p.add("CLAUDE.md", 1, "E4", "FAIL", "first line must be @AGENTS.md (the 20-line cap is rule B1)");
  for (const rel of nested(p)) {
    const dir = rel.slice(0, -"/AGENTS.md".length);
    if (!MANIFESTS.some((m) => p.exists(`${dir}/${m}`))) p.add(rel, 1, "E5", "FAIL", `nested AGENTS.md only in a package folder (${MANIFESTS.join(", ")}); ${dir} has none`);
    else if (p.lines(rel) > 40) p.add(rel, 41, "E5", "FAIL", `${p.lines(rel)} lines, nested AGENTS.md budget 40`);
  }
}

/** AGENTS.md files below the root, outside vendored, generated and fixture folders. */
const nested = (p: Project) => { const ex = exampleDirs(p); return p.walk(".", SKIP_DIRS).filter((f) => f.endsWith("/AGENTS.md") && !inert(f) && !inExample(ex, f)); };
