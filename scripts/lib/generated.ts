import { Project, parseHeader } from "./common";
import { declaredGenerated } from "./declared";

const GENERATED = ["docs/architecture/schema.md", "docs/architecture/code-map.md"];
// Schema sources (STANDARD.md §9, §12); a bare **/schema.ts or **/schema.sql in application code is not one.
const SOURCES = ["drizzle/**", "supabase/migrations/**", "prisma/schema.prisma", "migrations/**"];

/** K4, STANDARD.md §9 and §12: a generated document carries `generated: <source> @ <commit>`; WARN when migrations or schema files changed after that commit.
 *  Documents docs/workflow.md declares under `generated:` carry the same header; with `(source: <path>)` beside one, a source committed after the header commit FAILS. */
export function generated(p: Project) {
  const run = (...a: string[]) => { const r = Bun.spawnSync(["git", "-C", p.root, ...a]); return r.exitCode === 0 ? r.stdout.toString().trim() : ""; };
  const docs = [...GENERATED.map((file) => ({ file, source: undefined as string | undefined })), ...declaredGenerated(p).filter((d) => !GENERATED.includes(d.file))];
  for (const { file: rel, source } of docs.filter((d) => p.exists(d.file))) {
    const h = parseHeader(p.read(rel));
    const gen = h?.fields.generated?.match(/@\s*([0-9a-f]{7,40})\b/i);
    if (!h?.fields.generated || !gen) { p.add(rel, h?.line ?? 1, "K4", "FAIL", "generated document has no `generated: <source> @ <commit>` header"); continue; }
    if (!p.exists(".git")) continue;
    const since = run("log", "-1", "--format=%ct", gen[1]);
    if (source) {
      const last = run("log", "-1", "--format=%ct", "--", source);
      if (since && last && Number(last) > Number(since))
        p.add(rel, h.line, "K4", "FAIL", `stale generated document: its source ${source} was committed after the header commit; regenerate it`);
      continue;
    }
    if (GENERATED.includes(rel)) {
      const newest = run("log", "-1", "--format=%ct", "--", ...SOURCES.map((s) => `:(glob)${s}`));
      if (since && newest && Number(newest) > Number(since))
        p.add(rel, h.line, "K4", "WARN", "stale generated document: migrations or schema files changed after its header commit; regenerate it");
    }
  }
}
