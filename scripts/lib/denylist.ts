import { readFileSync } from "node:fs";
import { Project } from "./common";
import { repoFiles } from "./mdfiles";
import { wordRe } from "./technical";

export type DenyTerm = { term: string; line: number };

/** Terms from a deny-list file: one per line; blank lines and lines starting with `#` ignored. Each keeps its 1-based line number in that file. Throws when the file cannot be read. */
export function readDenyList(file: string): DenyTerm[] {
  return readFileSync(file, "utf8").split(/\r?\n/).map((t, i) => ({ term: t.trim(), line: i + 1 })).filter((x) => x.term && !x.term.startsWith("#"));
}

/** H9 (STANDARD.md §12): a line of any tracked text file (scripts/fixtures/ included) containing a deny-list term, as a whole word, any case. The finding names the file, the line and the deny-list line, never the term. */
export function denyList(p: Project, list: DenyTerm[]) {
  const terms = list.map((x) => ({ ...x, re: wordRe([x.term]) }));
  if (!terms.length) return;
  for (const rel of repoFiles(p, "text").sort()) {
    p.read(rel).split("\n").forEach((line, i) => {
      const hit = terms.find((x) => x.re.test(line));
      if (hit) p.add(rel, i + 1, "H9", "FAIL", `a term from line ${hit.line} of the deny-list file appears here; remove or reword it`);
    });
  }
}
