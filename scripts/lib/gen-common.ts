// Shared helpers for the generators (STANDARD.md §12): headers, marker blocks, frontmatter, write-or-check.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** Parse `<root> [--check] [--from-json file]`; exits 2 with usage when the root is not a directory. */
export function parseArgs(name: string, argv = process.argv.slice(2)) {
  const check = argv.includes("--check");
  const fj = argv.indexOf("--from-json");
  const fromJson = fj >= 0 ? argv[fj + 1] : undefined;
  const pos = argv.filter((a, i) => !a.startsWith("--") && !(fj >= 0 && i === fj + 1));
  const root = pos[0] ? resolve(pos[0]) : "";
  if (!root || !existsSync(root)) {
    console.error(`usage: ${name} <project-root> [--check]\nproject root not found: ${pos[0] ?? "(none)"}`);
    process.exit(2);
  }
  return { root, check, fromJson, adapter: argv.find((a) => a.startsWith("--adapter="))?.slice(10) };
}

/** Short commit that last touched the given project-relative paths (STANDARD_GEN_COMMIT overrides; "unknown" outside git). */
export function shortCommit(root: string, paths: string[] = []): string {
  if (process.env.STANDARD_GEN_COMMIT) return process.env.STANDARD_GEN_COMMIT;
  const p = Bun.spawnSync(["git", "log", "-1", "--format=%h", "--", ...paths], { cwd: root });
  return p.exitCode === 0 && p.stdout.toString().trim() ? p.stdout.toString().trim() : "unknown";
}

export const today = () => process.env.STANDARD_GEN_DATE ?? new Date().toISOString().slice(0, 10);

export const header = (source: string, commit: string) =>
  `<!-- layer: knowledge · status: living · generated: ${source} @ ${commit} · verified: ${today()} -->`;

/** --check ignores the commit and date in the generated header: they record provenance, not content. */
export const normalise = (t: string) => t.replace(/ @ \S+ · verified: [\d-]+ -->/, " @ - · verified: - -->");

/** Write `content` to project-relative `rel`, or in check mode report drift. Returns the process exit code. */
export function emit(root: string, rel: string, content: string, check: boolean, name: string): number {
  const file = join(root, rel);
  const old = existsSync(file) ? readFileSync(file, "utf8") : null;
  if (check) {
    if (old !== null && normalise(old) === normalise(content)) return 0;
    console.error(`${name}: ${rel} is ${old === null ? "missing" : "out of date"}; run ${name} ${root === "." ? "." : "<project-root>"} and commit the result`);
    return 1;
  }
  mkdirSync(dirname(file), { recursive: true });
  if (old !== content) writeFileSync(file, content);
  console.log(`${name}: ${old === content ? "unchanged" : "wrote"} ${rel}`);
  return 0;
}

/** YAML-ish frontmatter: flat `key: value` lines between the first two `---` lines. */
export function frontmatter(text: string): { fm: Record<string, string>; body: string } {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: text };
  const fm: Record<string, string> = {};
  for (const l of m[1].split("\n")) {
    const kv = l.match(/^([A-Za-z-]+):\s*(.*)$/);
    if (kv) fm[kv[1].toLowerCase()] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return { fm, body: m[2] };
}

/** Replace what follows `marker` up to the next heading (or end of file) with `body`; null when the marker is absent. */
export function replaceBlock(text: string, marker: string, body: string): string | null {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.trim() === marker);
  if (at < 0) return null;
  let end = lines.findIndex((l, i) => i > at && /^#{1,6}\s/.test(l));
  const tail = end < 0 ? [] : ["", ...lines.slice(end)];
  if (end < 0) end = lines.length;
  return [...lines.slice(0, at + 1), ...body.split("\n"), ...tail].join("\n").replace(/\n*$/, "\n");
}

/** Shared read-modify-write of a marker block in docs/README.md. */
export function emitBlock(root: string, marker: string, body: string, check: boolean, name: string): number {
  const rel = "docs/README.md";
  const file = join(root, rel);
  if (!existsSync(file)) { console.error(`${name}: ${rel} not found`); return 2; }
  const next = replaceBlock(readFileSync(file, "utf8"), marker, body);
  if (next === null) { console.error(`${name}: marker ${marker} not found in ${rel}`); return 2; }
  return emit(root, rel, next, check, name);
}

/** `git ls-files` (project-relative, forward slashes) for a root that is itself a repository; null outside one or when nothing is tracked, so callers fall back to a directory walk. Gitignored and untracked files are absent, so a dirty and a clean checkout generate the same output (CI sees tracked files only). */
export function trackedFiles(root: string): string[] | null {
  if (!existsSync(join(root, ".git"))) return null;
  try {
    const r = Bun.spawnSync(["git", "-C", root, "ls-files", "-z"]);
    const list = r.exitCode === 0 ? r.stdout.toString().split("\0").filter(Boolean) : [];
    return list.length ? list : null;
  } catch { return null; }
}
