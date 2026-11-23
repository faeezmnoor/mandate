import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export type Level = "FAIL" | "WARN";
export type Finding = { file: string; line: number; rule: string; level: Level; msg: string };

// Rule id -> STANDARD.md section it enforces. Every id needs scripts/fixtures/<id>/ (STANDARD.md §12).
export const RULES: Record<string, string> = {
  S1: "§3, §4", S2: "§3", S3: "§3, §12", S4: "§3, §12", S5: "§12", S6: "§4", S7: "§4", S8: "§4", S9: "§11, §12",
  B1: "§3, §8", B2: "§6", B3: "§7", B4: "§6", B5: "§3, §6", B6: "§8, §9", B7: "§6", H1: "§12", H2: "§12", H3: "§12",
  E1: "§6", E2: "§6", E3: "§6", E4: "§6", E5: "§6", E6: "§6, §12",
  ST1: "§7, §12", ST2: "§7, §12", ST3: "§7, §12", ST4: "§7, §12", ST5: "§7, §12", ST6: "§7, §12", ST7: "§12",
  O1: "§7, §12", O2: "§7, §12", O3: "§8, §12",
  K1: "§9, §12", K2: "§9, §12", K3: "§9, §12", K4: "§9, §12", K5: "§9, §12",
  H4: "§12", H5: "§12", H6: "§12", H7: "§12", H8: "§12", H9: "§12", M1: "§13",
  B8: "§1, §3", B9: "§1, §3", A1: "§11, §12", A2: "§11, §12", A3: "§11, §12",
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
  read(rel: string) { return this.exists(rel) ? readFileSync(this.path(rel), "utf8") : ""; }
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

/** Archived and record files are inert history: exempt from the Entry and One-home groups; hygiene (H), S3 and H3 still read them (STANDARD.md §12). */
export const inert = (rel: string) => /^docs\/(_archive|records)\//.test(rel);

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

/** Profile, version and UI/DB flags: docs/README.md declaration line first, AGENTS.md header comment as fallback (STANDARD.md §3, §4). */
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
