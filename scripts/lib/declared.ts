import { Project } from "./common";

const stripComments = (s: string) => s.replace(/<!--.*?-->/g, "");
/** Split on commas that are not inside parentheses. */
const splitTop = (s: string) => { const out: string[] = []; let d = 0, cur = ""; for (const c of s) { if (c === "(") d++; if (c === ")") d--; if (c === "," && d <= 0) { out.push(cur); cur = ""; } else cur += c; } return [...out, cur]; };
/** Names docs/workflow.md declares under `<key>:` (one per line or a bracketed list), e.g. `local-overrides: [acme-builder]`. */
export const entries = (p: Project, key: string): string[] => p.read("docs/workflow.md").split("\n").flatMap((l) => {
  const m = stripComments(l).match(new RegExp(`^\\s*(?:[-*]\\s+)?${key}:\\s*(.*)$`, "i"));
  return m ? splitTop(m[1].trim().replace(/^\[(.*)\]$/, "$1")).map((s) => s.trim()).filter((s) => s && !/[<>]/.test(s)) : [];
});
/** Gitignore-style glob to regex: `*` and `?` stay inside one segment, `**` spans segments, a trailing `/**` matches every file below the folder. */
export const globRe = (g: string) => {
  const body = g.replace(/^\.\//, "").replace(/\/\*\*$/, "/\u0001").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/?/g, "\0").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\0/g, "(?:.*/)?").replace(/\u0001/g, ".+");
  return new RegExp("^" + body + "$");
};

/** Paths or globs docs/workflow.md declares under `pinned-records: [a, docs/x/**]`: files outside docs/records/ that may carry `layer: records` (STANDARD.md §3, §12). */
export function pinnedRecords(p: Project): RegExp[] { return entries(p, "pinned-records").map(globRe); }

/** Folders docs/workflow.md declares under `examples: [docs/example/toy]`: each holds a separate repository kept as an example, which the root's
 *  S3, S4, E5 and O1 skip (its own STATE.md, roadmap and AGENTS.md belong to it); the Hygiene rules still read it, and the standard check runs on the
 *  folder as its own root. */
export function exampleDirs(p: Project): string[] { return entries(p, "examples").map((d) => d.replace(/^\.\//, "").replace(/\/+$/, "")); }
export const inExample = (dirs: string[], rel: string) => dirs.some((d) => rel.startsWith(d + "/"));

/** Files docs/workflow.md declares under `generated:`, one per line or a bracketed list, each optionally `(source: <path>)`: `- generated: docs/feasibility/models.md (source: src/registry.ts)`. */
export function declaredGenerated(p: Project): { file: string; source?: string }[] {
  return entries(p, "generated").flatMap((e) => {
    const m = e.match(/^(\S+?)(?:\s*\(\s*source:\s*([^)]+?)\s*\))?$/);
    return m ? [{ file: m[1].replace(/^\.\//, ""), source: m[2]?.replace(/^\.\//, "") }] : [];
  });
}

/** True when docs/README.md lists `rel`, or a glob that covers it (`docs/plans/**`), under its "Frozen and pinned" heading. */
export function listedPinned(p: Project, rel: string): boolean {
  let on = false;
  for (const l of p.read("docs/README.md").split("\n")) {
    if (/^#{1,6}\s/.test(l)) on = /frozen and pinned/i.test(l);
    else if (on && (l.includes(rel) || (l.match(/[^\s`'"()|,\[\]]*\*[^\s`'"()|,\[\]]*/g) ?? []).some((g) => globRe(g.replace(/[.;:]+$/, "")).test(rel)))) return true;
  }
  return false;
}
