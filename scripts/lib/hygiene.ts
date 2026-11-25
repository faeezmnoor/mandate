import { Project, LAYERS, STATUSES, parseHeader } from "./common";
import { links } from "./links";
import { hygieneRepo } from "./hygiene-repo";
import { repoFiles } from "./mdfiles";
import { unfilled } from "./unfilled";

const HOME_PATH = /(?<![\w.\-\/])\/(?:Users|home)\/[^\/\s]+\//;
const ROOT_FILES = ["AGENTS.md", "CLAUDE.md", "STATE.md", "DESIGN.md", "README.md", "CHANGELOG.md"];

/** Hygiene group, HARNESS.md §11: H1 absolute home paths, H2 dead relative links, H3 headers on records and archive files; H4-H8 in hygiene-repo.ts; H10 in unfilled.ts. */
export function hygiene(p: Project) {
  const docs = p.walk("docs");
  // H1 reads the same files as H4 to H8 (every tracked Markdown file, and .github/ and .claude/), as HARNESS.md §11 states.
  for (const rel of repoFiles(p)) {
    const lines = p.read(rel).split("\n");
    for (let i = 0; i < lines.length; i++)
      if (HOME_PATH.test(lines[i])) { p.add(rel, i + 1, "H1", "FAIL", "absolute home path (/Users/<name>/ or /home/<name>/); use a repo-relative path"); break; }
  }
  links(p, [...ROOT_FILES.filter((f) => p.seen(f)), ...docs].filter((f) => f.endsWith(".md")));
  // H3: records and archive files carry the same one-line header as every other docs/ file.
  for (const rel of docs.filter((f) => /^docs\/(records|_archive)\/.*\.md$/.test(f))) {
    const h = parseHeader(p.read(rel));
    if (!h) { p.add(rel, 1, "H3", "FAIL", "no header comment on a records or archive file"); continue; }
    const layer = h.fields.layer?.split(/\s/)[0], status = h.fields.status?.split(/\s/)[0];
    if (!LAYERS.includes(layer) || !STATUSES.includes(status)) p.add(rel, h.line, "H3", "FAIL", `layer/status invalid (layer=${h.fields.layer}, status=${h.fields.status})`);
  }
  hygieneRepo(p); // H4-H8 scan every tracked file, not only docs/
  unfilled(p); // H10: a template placeholder left unfilled
}
