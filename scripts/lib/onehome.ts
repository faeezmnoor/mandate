import { readdirSync } from "node:fs";
import { Project, inert, parseHeader } from "./common";
import { exampleDirs, inExample } from "./declared";

/** Lines outside fenced code blocks, with their 1-based numbers. */
export function prose(text: string) {
  let fence = false;
  return text.split("\n").map((t, i) => ({ t, n: i + 1 })).filter(({ t }) => {
    if (/^ {0,3}(```|~~~)/.test(t)) { fence = !fence; return false; }
    return !fence;
  });
}

// The roadmap is exempt from O1: HARNESS.md §6 gives it Now, Next and Later by id (a queue, not current state).
const ROADMAP = "docs/roadmap.md";

/** Single-source-of-truth group, HARNESS.md §6, §7 and §11: O1 one "## Now" (STATE.md), O2 no status prose in the roadmap, O3 no verdicts or council text in spec or plan. */
export function onehome(p: Project) {
  const md = [...readdirSync(p.root).filter((f) => f.endsWith(".md") && p.visible(f)), ...p.walk("docs").filter((f) => f.endsWith(".md"))];
  const examples = exampleDirs(p);
  for (const rel of md) {
    if (rel === "STATE.md" || rel === ROADMAP || inert(rel) || inExample(examples, rel)) continue;
    const hit = prose(p.read(rel)).find(({ t }) => /^##\s+Now\s*$/i.test(t));
    if (hit) p.add(rel, hit.n, "O1", "FAIL", 'a second "## Now" heading; current state has a single source of truth, STATE.md');
  }
  if (p.exists("docs/roadmap.md")) {
    const text = p.read("docs/roadmap.md");
    const hdr = parseHeader(text)?.line;
    for (const { t, n } of prose(text))
      if (n !== hdr && (/^Status:/i.test(t) || /verified:/i.test(t))) { p.add("docs/roadmap.md", n, "O2", "FAIL", "status prose in the roadmap; the roadmap holds direction, status lives in STATE.md"); break; }
  }
  for (const rel of p.walk("docs/slices").filter((f) => /\/(spec|plan)\.md$/.test(f))) {
    const hit = prose(p.read(rel)).find(({ t }) => /^(VERDICT|COUNCIL):/.test(t));
    if (hit) p.add(rel, hit.n, "O3", "FAIL", "verdict or council text in a spec or plan; reviews are records under docs/records/");
  }
}
