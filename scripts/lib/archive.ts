import { Project } from "./common";

const clean = (c: string) => c.trim().replace(/^`|`$/g, "").replace(/^\.\//, "");

/** H7, STANDARD.md §12: one docs/_archive/index.md row per archived file, and no row without a file. A row's "Archived to" cell is its second column. */
export function archiveIndex(p: Project) {
  const idx = "docs/_archive/index.md";
  const files = p.walk("docs/_archive").filter((f) => f !== idx);
  if (!files.length && !p.exists(idx)) return;
  const rows = p.read(idx).split("\n").map((t, i) => ({ cells: t.split("|").slice(1, -1).map(clean), n: i + 1, t }))
    .filter((r) => /^\s*\|/.test(r.t) && r.cells.length >= 2 && !/^[-: ]+$/.test(r.cells[0]) && !/^original path$/i.test(r.cells[0]));
  const dest = (c: string) => (c.startsWith("docs/_archive/") ? c : `docs/_archive/${c}`);
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(dest(r.cells[1]), (counts.get(dest(r.cells[1])) ?? 0) + 1);
  for (const f of files) {
    const n = counts.get(f) ?? 0;
    if (n !== 1) p.add(p.exists(idx) ? idx : f, 1, "H7", "FAIL", `${f} has ${n} row(s) in docs/_archive/index.md; one row per archived file`);
  }
  for (const r of rows) if (!p.exists(dest(r.cells[1]))) p.add(idx, r.n, "H7", "FAIL", `row points at ${r.cells[1]}, which does not exist; no row without a file`);
}
