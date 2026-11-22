import { dirname, join, normalize } from "node:path";
import { Project, inert } from "./common";
import { prose } from "./onehome";

const LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^)]*["'])?\s*\)/g;
const slug = (h: string) => h.trim().toLowerCase().replace(/[`*_~]/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-");

/** Heading anchors of a markdown file, GitHub style, with -1, -2 suffixes for repeats. */
function anchors(text: string) {
  const seen = new Map<string, number>(), out = new Set<string>();
  for (const { t } of prose(text)) {
    const m = t.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
    if (!m) continue;
    const s = slug(m[1]), n = seen.get(s) ?? 0;
    seen.set(s, n + 1);
    out.add(n ? `${s}-${n}` : s);
  }
  return out;
}

/** H2: a relative markdown link whose file or heading anchor does not exist (WARN, not FAIL, in an inert file under docs/_archive/ or docs/records/). Links with a scheme, a leading slash or inside code are skipped. */
export function links(p: Project, files: string[]) {
  for (const rel of files) {
    const level = inert(rel) ? "WARN" : "FAIL";
    for (const { t, n } of prose(p.read(rel))) {
      for (const m of t.replace(/`[^`]*`/g, "").matchAll(LINK)) {
        const [path, frag] = m[1].split("#");
        if (/^[a-z][a-z0-9+.-]*:/i.test(m[1]) || m[1].startsWith("/") || (!path && !frag)) continue;
        const target = path ? normalize(join(dirname(rel), decodeURI(path.split("?")[0]))) : rel;
        if (target.startsWith("..") || !p.exists(target)) { p.add(rel, n, "H2", level, `dead link: ${m[1]} (no such file)`); continue; }
        if (frag && target.endsWith(".md") && !anchors(p.read(target)).has(frag.toLowerCase()))
          p.add(rel, n, "H2", level, `dead link: ${m[1]} (no heading "${frag}" in ${target})`);
      }
    }
  }
}
