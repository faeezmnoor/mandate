import { Project } from "./common";

const clean = (c: string) => c.trim().replace(/^`+|`+$/g, "").replace(/^\.\//, "").replace(/#.*$/, "");
const none = (c: string) => c === "" || /^(-|—|–|n\/a|none)$/i.test(c);

/** The Disposition table of a plan (HARNESS.md §12 step 2): the first table after a heading containing "Disposition", else the first table with source, destination and action columns. */
export function dispositionRows(text: string) {
  const lines = text.split("\n");
  const cells = (l: string) => l.split("|").slice(1, -1).map((c) => c.trim());
  const hdrAt = (from: number) => lines.findIndex((l, i) => i >= from && /^\s*\|/.test(l) && ["source", "destination", "action"].every((k) => cells(l).some((c) => c.toLowerCase() === k)));
  const h = lines.findIndex((l) => /^#{1,6}\s.*disposition/i.test(l));
  const at = hdrAt(h < 0 ? 0 : h);
  if (at < 0) return null;
  const head = cells(lines[at]).map((c) => c.toLowerCase());
  const col = (k: string) => head.indexOf(k);
  const rows: { source: string; dest: string; action: string; line: number }[] = [];
  for (let i = at + 2; i < lines.length && /^\s*\|/.test(lines[i]); i++) {
    const c = cells(lines[i]);
    rows.push({ source: clean(c[col("source")] ?? ""), dest: clean(c[col("destination")] ?? ""), action: (c[col("action")] ?? "").toLowerCase().replace(/[*`]/g, "").trim(), line: i + 1 });
  }
  return rows;
}

/** M1, HARNESS.md §12: every destination exists; a retire/archive row has its archive file and an index row; a moved source is gone; presence is lstat, so a tracked symlink counts whatever its target (a dangling one adds a WARN). Null when the plan has no Disposition table. */
export function checkDisposition(p: Project, planRel: string): boolean {
  const rows = dispositionRows(p.read(planRel));
  if (!rows) return false;
  const idxCells = p.read("docs/_archive/index.md").split("\n").filter((l) => /^\s*\|/.test(l)).map((l) => l.split("|").slice(1, -1).map(clean));
  const fail = (line: number, msg: string) => p.add(planRel, line, "M1", "FAIL", msg);
  const warn = (line: number, msg: string) => p.add(planRel, line, "M1", "WARN", msg);
  for (const r of rows) {
    const retire = /^(retire|archive)/.test(r.action);
    const label = r.source || "(no source)";
    if (retire) {
      if (none(r.dest) || !p.present(r.dest)) fail(r.line, `${label}: ${r.action} row has no archive file at "${r.dest}"`);
      if (!idxCells.some((c) => c.includes(r.source) || (r.dest !== "" && c.slice(1).includes(r.dest) && c.some((x) => x === r.source))))
        fail(r.line, `${label}: ${r.action} row has no row in docs/_archive/index.md`);
    } else if (none(r.dest) || !p.present(r.dest)) fail(r.line, `${label}: destination "${r.dest}" is missing`);
    if (!none(r.dest) && p.dangling(r.dest)) warn(r.line, `${label}: destination "${r.dest}": symlink target absent`);
    if (/^move/.test(r.action) && r.source && p.present(r.source)) fail(r.line, `${label}: move row, but the source still exists`);
  }
  return true;
}

/** Optional lint step: every docs/slices/<id>-<slug>/plan.md that carries a Disposition table is checked (M1). */
export function dispositionAll(p: Project) {
  for (const rel of p.walk("docs/slices").filter((f) => /\/plan\.md$/.test(f) && !/\/_/.test(f))) checkDisposition(p, rel);
}
