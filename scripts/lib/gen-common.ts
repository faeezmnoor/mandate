// Shared helpers for the generators (HARNESS.md §11): headers, marker blocks, frontmatter, write-or-check.
import { closeSync, constants, existsSync, fstatSync, ftruncateSync, lstatSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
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

/** Short commit that last touched the given project-relative paths (MANDATE_GEN_COMMIT overrides; "unknown" outside git). */
export function shortCommit(root: string, paths: string[] = []): string {
  if (process.env.MANDATE_GEN_COMMIT) return process.env.MANDATE_GEN_COMMIT;
  const p = Bun.spawnSync(["git", "log", "-1", "--format=%h", "--", ...paths], { cwd: root });
  return p.exitCode === 0 && p.stdout.toString().trim() ? p.stdout.toString().trim() : "unknown";
}

export const today = () => process.env.MANDATE_GEN_DATE ?? new Date().toISOString().slice(0, 10);

export const header = (source: string, commit: string) =>
  `<!-- layer: knowledge · status: living · generated: ${source} @ ${commit} · verified: ${today()} -->`;

/** --check ignores the commit and date in the generated header: they record provenance, not content. */
export const normalise = (t: string) => t.replace(/ @ \S+ · verified: [\d-]+ -->/, " @ - · verified: - -->");

/** The first segment of project-relative `rel` that is a symbolic link, dangling or not, checked from below `root` (never
 *  `root` or its parents, so a root reached through a link is written normally); null when none is. */
export function linkOnPath(root: string, rel: string): string | null {
  const parts = rel.split(/[\\/]+/).filter(Boolean);
  for (let i = 1; i <= parts.length; i++) {
    const seg = parts.slice(0, i).join("/");
    try { if (lstatSync(join(root, seg)).isSymbolicLink()) return seg; } catch { return null; } // a missing segment: nothing below it exists
  }
  return null;
}
/** The refusal printed for `rel` when `seg` on its way is a symbolic link (the scaffold prints it after "refused"). */
export const refusal = (rel: string, seg: string) =>
  `\`${rel}\`: \`${seg}\` is a symbolic link, and nothing is written through one; replace it with a folder or file and run again`;
/** A generator's check before it writes `rel`: true, with the refusal on stderr, when a link lies on the way. */
export function refused(root: string, rel: string, name: string): boolean {
  const seg = linkOnPath(root, rel);
  if (seg) console.error(`${name}: refused ${refusal(rel, seg)}`);
  return seg !== null;
}
/** Write a file that must not exist yet: anything at the path, a symbolic link (dangling or not) included, fails with EEXIST. */
export function writeNew(file: string, content: string | Buffer) { writeFileSync(file, content, { flag: "wx" }); }
/** Replace a file's content without following a symbolic link at its last segment (ELOOP), and never a file with a
 *  second hard link (EMLINK, checked on the open file before it is emptied): its other path may lie outside the project. */
export function writeOver(file: string, content: string | Buffer) {
  const fd = openSync(file, constants.O_WRONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    if (fstatSync(fd).nlink > 1) throw Object.assign(new Error(`${file}: more than one hard link`), { code: "EMLINK" });
    ftruncateSync(fd, 0); writeFileSync(fd, content);
  } finally { closeSync(fd); }
}
/** The refusal printed for `rel` when it has a second hard link. */
export const hardLinked = (rel: string) =>
  `\`${rel}\`: it has a second hard link, and a file shared with another path is never written; give it a copy of its own and run again`;

/** Write `content` to project-relative `rel`, or in check mode report drift. Returns the process exit code. A symbolic
 *  link on the way below `root`, or a file with a second hard link, is refused in write mode (exit 2); `--check` only reads. */
export function emit(root: string, rel: string, content: string, check: boolean, name: string): number {
  const file = join(root, rel);
  if (!check && refused(root, rel, name)) return 2;
  const old = existsSync(file) ? readFileSync(file, "utf8") : null;
  if (check) {
    if (old !== null && normalise(old) === normalise(content)) return 0;
    console.error(`${name}: ${rel} is ${old === null ? "missing" : "out of date"}; run ${name} ${root === "." ? "." : "<project-root>"} and commit the result`);
    return 1;
  }
  mkdirSync(dirname(file), { recursive: true });
  try { if (old === null) writeNew(file, content); else if (old !== content) writeOver(file, content); } catch (e) {
    const code = (e as NodeJS.ErrnoException).code; // a link made after the check (EEXIST, ELOOP) or a second hard link
    if (code !== "EEXIST" && code !== "ELOOP" && code !== "EMLINK") throw e;
    console.error(`${name}: refused ${code === "EMLINK" ? hardLinked(rel) : refusal(rel, rel)}`);
    return 2;
  }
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
  if (!check && refused(root, rel, name)) return 2;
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
