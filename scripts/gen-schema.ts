// gen-schema <project-root> [--check] [--adapter=drizzle|supabase|prisma]: real schema -> docs/architecture/schema.md (STANDARD.md §9, §12). Adapters: drizzle, supabase (SQL migrations incl. policies); both together merge (tables from Drizzle, policies from SQL).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { emit, header, parseArgs, shortCommit, trackedFiles } from "./lib/gen-common";
import { parseDrizzle, type Parsed } from "./lib/drizzle-parse";
import { parseSql } from "./lib/sql-parse";
import { renderSchema } from "./lib/schema-render";

const { root, check, adapter: forced } = parseArgs("gen-schema");
const NAME = "gen-schema";

// In a git repository only tracked files count (a gitignored file never changes the output); outside one, the directory is walked.
const trackedList = trackedFiles(root), tracked = trackedList && new Set(trackedList.map((f) => join(root, f)));
const walk = (dir: string, keep: (p: string) => boolean): string[] =>
  !existsSync(dir) || !statSync(dir).isDirectory() ? [] : readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.name === "node_modules" || e.name.startsWith(".") ? [] : e.isDirectory() ? walk(join(dir, e.name), keep) : keep(join(dir, e.name)) && (!tracked || tracked.has(join(dir, e.name))) ? [join(dir, e.name)] : []);

/** The schema files drizzle.config.* names (files, directories or globs), else any db/schema.ts at any depth. */
function drizzleFiles(): string[] | null {
  const cfg = readdirSync(root).find((f) => /^drizzle\.config\.(ts|js|mjs|cjs|mts|cts)$/.test(f));
  let files: string[] = [];
  if (cfg) {
    const m = readFileSync(join(root, cfg), "utf8").match(/\bschema\s*:\s*(\[[^\]]*\]|["'`][^"'`]*["'`])/);
    for (const lit of m?.[1].matchAll(/["'`]([^"'`]+)["'`]/g) ?? []) {
      const p = join(root, lit[1]);
      if (lit[1].includes("*")) files.push(...[...new Bun.Glob(lit[1].replace(/^\.\//, "")).scanSync({ cwd: root })].map((f) => join(root, f)));
      else if (existsSync(p) && statSync(p).isDirectory()) files.push(...walk(p, (f) => /\.(ts|js|mjs)$/.test(f)));
      else if (existsSync(p)) files.push(p);
    }
  }
  if (!files.length) files = walk(root, (f) => /[\\/]db[\\/]schema\.ts$/.test(f));
  return cfg || files.length ? [...new Set(files)].sort() : null;
}

const sqlFiles = () => walk(join(root, "supabase/migrations"), (f) => f.endsWith(".sql")).sort();
const hasSql = sqlFiles().length > 0;
const adapter = forced ?? (drizzleFiles() ? (hasSql ? "drizzle+supabase" : "drizzle") : hasSql ? "supabase" : existsSync(join(root, "prisma/schema.prisma")) ? "prisma" : "none");
if (adapter === "prisma") { console.error(`${NAME}: ${adapter} adapter not implemented`); process.exit(2); }
const dFiles = adapter.includes("drizzle") ? drizzleFiles() ?? [] : [], sFiles = adapter.includes("supabase") ? sqlFiles() : [];
if (!dFiles.length && !sFiles.length) { console.error(`${NAME}: no schema found (looked for drizzle.config.*, **/db/schema.ts, supabase/migrations/*.sql, prisma/schema.prisma)`); process.exit(2); }

const rel = (fs: string[]) => fs.map((f) => relative(root, f));
const d = dFiles.length ? parseDrizzle(dFiles.map((f) => readFileSync(f, "utf8"))) : null;
const s = sFiles.length ? parseSql(sFiles.map((f) => readFileSync(f, "utf8"))) : null;
const parsed: Parsed = d && s ? { tables: d.tables.map((t) => ({ ...t, rls: s.rls?.includes(t.name) ?? false })), policies: s.policies, roles: s.roles } : (d ?? s)!;
if (!parsed.tables.length) { console.error(`${NAME}: no tables found in ${[...rel(dFiles), ...rel(sFiles)].join(", ")}`); process.exit(1); }
const source = [d && `drizzle (${rel(dFiles).join(", ")})`, s && `supabase (${rel(sFiles).join(", ")})`].filter(Boolean).join(" + ");
process.exit(emit(root, "docs/architecture/schema.md", renderSchema(parsed, header(source, shortCommit(root, [...rel(dFiles), ...rel(sFiles)])), source), check, NAME));
