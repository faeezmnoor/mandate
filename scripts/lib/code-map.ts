// Code-map building blocks (STANDARD.md §9, §12): file discovery, exports, workspace grouping, container lookup, 90-day activity, rendering.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { trackedFiles } from "./gen-common";

export type Mod = { path: string; lines: number; exports: string[] };
export type Group = { name: string; mods: Mod[]; container?: string; busiest: [string, number][] };

const CODE = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts|py)$/;
const SKIP = new Set(["node_modules", "dist", "build", "coverage", "docs", "target", "out", "venv", "__pycache__"]);
export const WINDOW_DAYS = 90;

/** Source files of the project: the tracked files of a git repository (so a gitignored file is never listed), else a directory walk; the same dot-directory and SKIP exclusions apply either way. */
export function codeFiles(root: string): string[] {
  const tracked = trackedFiles(root);
  if (!tracked) return walkCode(root);
  return tracked.filter((f) => CODE.test(f) && !f.split("/").slice(0, -1).some((d) => d.startsWith(".") || SKIP.has(d)) && existsSync(join(root, f))).sort((a, b) => (a < b ? -1 : 1));
}

function walkCode(root: string, dir = ""): string[] {
  const abs = join(root, dir);
  if (!existsSync(abs) || !statSync(abs).isDirectory()) return [];
  return readdirSync(abs, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) return e.name.startsWith(".") || SKIP.has(e.name) ? [] : walkCode(root, rel);
    return CODE.test(e.name) ? [rel] : [];
  });
}

/** Exported names: TS/JS `export function|const|let|var|class|enum|type|interface|{ ... }` and `export default` (as "default"); Python `def`/`class` at column 0. */
export function exportsOf(path: string, text: string): string[] {
  const out: string[] = [];
  if (path.endsWith(".py")) {
    for (const m of text.matchAll(/^(?:async\s+)?(?:def|class)\s+(\w+)/gm)) out.push(m[1]);
    return out;
  }
  for (const m of text.matchAll(/^export\s+([^\n]*)/gm)) {
    const rest = m[1];
    let k: RegExpMatchArray | null;
    if (/^default\b/.test(rest)) out.push("default");
    else if ((k = rest.match(/^\{([^}]*)\}/))) for (const n of k[1].split(",")) { const id = n.trim().split(/\s+as\s+/).pop()!.replace(/^type\s+/, ""); if (id) out.push(id); }
    else if ((k = rest.match(/^(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|enum|type|interface)\s+(\w+)/))) out.push(k[1]);
  }
  return out;
}

export function module(root: string, path: string): Mod {
  const text = readFileSync(join(root, path), "utf8");
  return { path, lines: text.replace(/\n$/, "").split("\n").length, exports: [...new Set(exportsOf(path, text))] };
}

/** Workspace package directories (package.json `workspaces` array or `{ packages }`; `dir/*` and `dir/**` expand one level, plain dirs as written). */
export function workspaceDirs(root: string): string[] {
  const f = join(root, "package.json");
  if (!existsSync(f)) return [];
  let ws: unknown;
  try { const j = JSON.parse(readFileSync(f, "utf8")); ws = Array.isArray(j.workspaces) ? j.workspaces : j.workspaces?.packages; } catch { return []; }
  const dirs: string[] = [];
  for (const pat of Array.isArray(ws) ? ws.filter((x): x is string => typeof x === "string") : []) {
    const base = pat.replace(/^\.\//, "").replace(/\/\*{1,2}$/, "");
    if (base === pat.replace(/^\.\//, "")) { if (existsSync(join(root, base))) dirs.push(base); continue; }
    const abs = join(root, base);
    if (existsSync(abs) && statSync(abs).isDirectory()) for (const e of readdirSync(abs, { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith(".") && !SKIP.has(e.name)) dirs.push(`${base}/${e.name}`);
  }
  return dirs.sort((a, b) => b.length - a.length);
}

export const groupOf = (path: string, ws: string[]) => ws.find((w) => path.startsWith(`${w}/`)) ?? (path.includes("/") ? path.split("/")[0] : "(root)");

/** Rows of the first table in docs/architecture/overview.md with a Container column and a Code column: [container, code paths]. */
export function containers(root: string): [string, string[]][] {
  const f = join(root, "docs/architecture/overview.md");
  if (!existsSync(f)) return [];
  const rows = readFileSync(f, "utf8").split("\n").filter((l) => l.startsWith("|")).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
  const at = rows.findIndex((r) => r.some((c) => /^container$/i.test(c)) && r.some((c) => /^code\b/i.test(c)));
  if (at < 0) return [];
  const ci = rows[at].findIndex((c) => /^container$/i.test(c)), pi = rows[at].findIndex((c) => /^code\b/i.test(c));
  return rows.slice(at + 1).filter((r) => !/^[-: ]+$/.test(r[ci] ?? "-") && r[ci]).map((r) => [r[ci], (r[pi] ?? "").split(/[,;]/).map((p) => p.replace(/[`*]/g, "").trim().replace(/^\.\//, "").replace(/\/\*{0,2}$/, "")).filter(Boolean)]);
}

export const containerOf = (group: string, rows: [string, string[]][]) =>
  rows.find(([, ps]) => ps.some((p) => p === group || group.startsWith(`${p}/`) || p.startsWith(`${group}/`)))?.[0];

/** Commits per file in the 90 days up to `date`, from git; empty outside a repository. */
export function activity(root: string, date: string): Map<string, number> {
  const since = new Date(Date.parse(date) - WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
  const r = Bun.spawnSync(["git", "log", `--since=${since}T00:00:00Z`, `--until=${date}T23:59:59Z`, "--name-only", "--format="], { cwd: root });
  const counts = new Map<string, number>();
  if (r.exitCode === 0) for (const l of r.stdout.toString().split("\n")) if (l.trim()) counts.set(l.trim(), (counts.get(l.trim()) ?? 0) + 1);
  return counts;
}

export function buildGroups(root: string, files: string[], date: string): Group[] {
  const ws = workspaceDirs(root), rows = containers(root), act = activity(root, date), by = new Map<string, Mod[]>();
  for (const f of files) { const g = groupOf(f, ws); by.set(g, [...(by.get(g) ?? []), module(root, f)]); }
  return [...by.keys()].sort((a, b) => (a === "(root)" ? -1 : b === "(root)" ? 1 : a < b ? -1 : 1)).map((name) => {
    const mods = by.get(name)!;
    const busiest = mods.filter((m) => act.get(m.path)).map((m): [string, number] => [m.path, act.get(m.path)!])
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 10);
    return { name, mods, container: containerOf(name, rows), busiest };
  });
}

export const ACTIVITY = "## Activity (informational, not checked)";
export const structural = (t: string) => t.split(ACTIVITY)[0].trimEnd();

const MAX_EXPORTS = 12;
const names = (e: string[]) => (e.length ? e.slice(0, MAX_EXPORTS).join(", ") + (e.length > MAX_EXPORTS ? `, +${e.length - MAX_EXPORTS} more` : "") : "-");

export function renderCodeMap(groups: Group[], header: string, date: string): string {
  const since = new Date(Date.parse(date) - WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
  const out = [header, "# Code map", "", `Generated from the repository files and git history. Do not edit by hand: run \`bun run scripts/gen-code-map.ts <project-root>\` and commit the result.`, "",
    "## Folders", "", "| Folder | Container | Files | Lines |", "| --- | --- | --- | --- |"];
  for (const g of groups) out.push(`| ${g.name} | ${g.container ?? "-"} | ${g.mods.length} | ${g.mods.reduce((n, m) => n + m.lines, 0)} |`);
  out.push("");
  for (const g of groups) {
    out.push(`## ${g.name}`, "", ...(g.container ? [`Container: ${g.container}`, ""] : []), "| Module | Lines | Exports |", "| --- | --- | --- |");
    for (const m of g.mods) out.push(`| \`${m.path}\` | ${m.lines} | ${names(m.exports)} |`);
    out.push("");
  }
  const act = groups.filter((g) => g.busiest.length);
  if (act.length) out.push(ACTIVITY, "", `Busiest files per folder by commits from ${since} to ${date}. \`--check\` ignores everything from this heading on.`, "");
  for (const g of act) out.push(`### ${g.name}`, "", ...g.busiest.map(([p, n], i) => `${i + 1}. \`${p}\` (${n} commit${n === 1 ? "" : "s"})`), "");
  return out.join("\n");
}
