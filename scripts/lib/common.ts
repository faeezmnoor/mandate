import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export type Level = "FAIL" | "WARN";
export type Finding = { file: string; line: number; rule: string; level: Level; msg: string };

// Rule id -> HARNESS.md section it enforces. Every id needs scripts/fixtures/<id>/ (HARNESS.md §11).
export const RULES: Record<string, string> = {
  S1: "§2, §3", S2: "§2", S3: "§2, §11", S4: "§2, §11", S5: "§11", S6: "§3", S7: "§3", S8: "§3", S9: "§10, §11",
  B1: "§2, §7", B2: "§5", B3: "§6", B4: "§5", B5: "§2, §5", B6: "§7, §8", B7: "§5", H1: "§11", H2: "§11", H3: "§11",
  E1: "§5", E2: "§5", E3: "§5", E4: "§5", E5: "§5", E6: "§5, §11",
  ST1: "§6, §11", ST2: "§6, §11", ST3: "§6, §11", ST4: "§6, §11", ST5: "§6, §11", ST6: "§6, §11", ST7: "§11",
  O1: "§6, §11", O2: "§6, §11", O3: "§7, §11",
  K1: "§8, §11", K2: "§8, §11", K3: "§8, §11", K4: "§8, §11", K5: "§8, §11",
  H4: "§11", H5: "§11", H6: "§11", H7: "§11", H8: "§11", H9: "§11", H10: "§11", M1: "§12",
  B8: "§2", B9: "§2", A1: "§10, §11", A2: "§10, §11", A3: "§10, §11", A4: "§10, §11",
};
export const LAYERS = ["state", "knowledge", "records"];
export const STATUSES = ["living", "frozen", "record", "archived"];
export const PROFILES = ["minimal", "standard", "full"] as const;
export type Profile = (typeof PROFILES)[number];

export class Project {
  private trackedSet?: Set<string> | null;
  constructor(public root: string, public findings: Finding[] = []) {}
  /** `git ls-files` for a project root that is itself a repository; null (no filtering, disk walk) when git is absent, the root is not a repository, or nothing is tracked yet. */
  tracked(): Set<string> | null {
    if (this.trackedSet !== undefined) return this.trackedSet;
    let set: Set<string> | null = null;
    if (existsSync(join(this.root, ".git"))) {
      try {
        const r = Bun.spawnSync(["git", "-C", this.root, "ls-files", "-z"]);
        const list = r.exitCode === 0 ? r.stdout.toString().split("\0").filter(Boolean) : [];
        if (list.length) set = new Set(list);
      } catch { /* git absent: walk the disk */ }
    }
    return (this.trackedSet = set);
  }
  /** False only for a file a git repository does not track (untracked or ignored); such a file is invisible to the lint, as it is in CI. */
  visible(rel: string) { const t = this.tracked(); return !t || t.has(rel.replace(/^\.\//, "")); }
  /** exists on disk and visible to the lint. */
  seen(rel: string) { return this.exists(rel) && this.visible(rel); }
  path(rel: string) { return join(this.root, rel); }
  exists(rel: string) { return existsSync(this.path(rel)); }
  /** the entry is present in the tree: a symlink counts whatever its target (lstat, not stat). */
  present(rel: string) { try { lstatSync(this.path(rel)); return true; } catch { return false; } }
  /** a symlink entry whose target is absent. */
  dangling(rel: string) { return this.present(rel) && !this.exists(rel); }
  /** the text of a regular file (a link is followed), else "": a named pipe or a device is never read, so a run cannot block on one. */
  read(rel: string) { return regular(this.path(rel)) ? readFileSync(this.path(rel), "utf8") : ""; }
  lines(rel: string) { return countLines(this.read(rel)); }
  add(file: string, line: number, rule: string, level: Level, msg: string) {
    this.findings.push({ file, line, rule, level, msg });
  }
  /** All files under a project-relative dir, as project-relative paths (skips dot dirs other than .claude). */
  walk(rel: string, skip: ReadonlySet<string> = new Set()): string[] {
    const abs = this.path(rel);
    if (!existsSync(abs) || !statSync(abs).isDirectory()) return [];
    return readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
      const p = join(rel, e.name);
      if (e.isDirectory()) return (e.name.startsWith(".") && e.name !== ".claude") || skip.has(e.name) ? [] : this.walk(p, skip);
      return this.visible(p) ? [p] : [];
    });
  }
}

/** Archived and record files are inert history: exempt from the Entry and Single-source-of-truth groups; hygiene (H), H3 and S4 (records only, a warning) still read them; S3 does not (HARNESS.md §11). */
export const inert = (rel: string) => /^docs\/(_archive|records)\//.test(rel);

/** True for a regular file, a link to one included (stat follows links); false for a folder, a named pipe, a device or nothing. */
export function regular(path: string) { try { return statSync(path).isFile(); } catch { return false; } }

/** wc -l semantics: a trailing newline does not add a line. */
export function countLines(text: string) {
  if (text === "") return 0;
  const n = text.split("\n").length;
  return text.endsWith("\n") ? n - 1 : n;
}

/** Parse "key: value · key: value" pairs from the first HTML comment containing `layer:` or `mandate:`. */
export function parseHeader(text: string): { fields: Record<string, string>; line: number } | null {
  const lines = text.split("\n");
  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    const m = lines[i].match(/^<!--\s*((?:layer|mandate):.*?)\s*-->/);
    if (!m) continue;
    const fields: Record<string, string> = {};
    for (const part of m[1].split("·")) {
      const kv = part.trim().match(/^([a-z]+):\s*(.*)$/i);
      if (kv) fields[kv[1].toLowerCase()] = kv[2].trim();
    }
    return { fields, line: i + 1 };
  }
  return null;
}

export type Declaration = {
  profile?: string; version?: string; ui?: string; db?: string; source: string;
  agentsProfile?: string; docsProfile?: string; docsMalformed: boolean;
  docsUi?: string; docsDb?: string; agentsUi?: string; agentsDb?: string;
};

/** Profile, version and UI/DB flags: docs/README.md declaration line first, AGENTS.md header comment as fallback (HARNESS.md §2, §3). */
export function readDeclaration(p: Project): Declaration {
  const docsText = p.read("docs/README.md");
  const kv = parseDeclLine(docsText);
  const f = parseHeader(p.read("AGENTS.md"))?.fields ?? {};
  const agentsProfile = f.profile?.toLowerCase();
  const docsProfile = kv?.profile;
  const flag = (a?: string) => (a === "yes" || a === "no" ? a : undefined);
  const lc = (a?: string) => a?.toLowerCase();
  return {
    profile: docsProfile ?? agentsProfile, version: kv?.version ?? f.mandate, source: kv ? "docs/README.md" : "AGENTS.md",
    ui: flag(kv?.ui ?? lc(f.ui)), db: flag(kv?.db ?? lc(f.db)), agentsProfile, docsProfile,
    docsUi: flag(kv?.ui), docsDb: flag(kv?.db), agentsUi: flag(lc(f.ui)), agentsDb: flag(lc(f.db)),
    docsMalformed: !kv && docsText !== "",
  };
}

/** The docs/README.md declaration: an unordered set of `Key: value` pairs separated by `·`, `|` or `,`; keys case-insensitive. Needs a Harness version and a Profile. */
function parseDeclLine(text: string): { version: string; profile: string; ui?: string; db?: string } | null {
  for (const line of text.split("\n")) {
    if (!/^\s*harness:\s*mandate\s/i.test(line)) continue;
    const kv: Record<string, string> = {};
    for (const part of line.split(/[·|,]/)) {
      const m = part.trim().match(/^([a-z]+):\s*(.*)$/i);
      if (m) kv[m[1].toLowerCase()] = m[2].trim();
    }
    const version = kv.harness?.match(/^mandate\s+(\S+)/i)?.[1];
    if (!version || !kv.profile) return null;
    return { version, profile: kv.profile.toLowerCase().split(/\s/)[0], ui: kv.ui?.toLowerCase(), db: kv.db?.toLowerCase() };
  }
  return null;
}
