#!/usr/bin/env bun
// @bun
// mandate-check-version: 0.1.0

// scripts/mandate-check.ts
import { resolve, join as join4 } from "path";
import { existsSync as existsSync3, statSync as statSync3, readFileSync as readFileSync4 } from "fs";

// scripts/lib/version.ts
var EMBEDDED_VERSION = "0.1.0";

// scripts/lib/common.ts
import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
var RULES = {
  S1: "\xA72, \xA73",
  S2: "\xA72",
  S3: "\xA72, \xA711",
  S4: "\xA72, \xA711",
  S5: "\xA711",
  S6: "\xA73",
  S7: "\xA73",
  S8: "\xA73",
  S9: "\xA710, \xA711",
  B1: "\xA72, \xA77",
  B2: "\xA75",
  B3: "\xA76",
  B4: "\xA75",
  B5: "\xA72, \xA75",
  B6: "\xA77, \xA78",
  B7: "\xA75",
  H1: "\xA711",
  H2: "\xA711",
  H3: "\xA711",
  E1: "\xA75",
  E2: "\xA75",
  E3: "\xA75",
  E4: "\xA75",
  E5: "\xA75",
  E6: "\xA75, \xA711",
  ST1: "\xA76, \xA711",
  ST2: "\xA76, \xA711",
  ST3: "\xA76, \xA711",
  ST4: "\xA76, \xA711",
  ST5: "\xA76, \xA711",
  ST6: "\xA76, \xA711",
  ST7: "\xA711",
  O1: "\xA76, \xA711",
  O2: "\xA76, \xA711",
  O3: "\xA77, \xA711",
  K1: "\xA78, \xA711",
  K2: "\xA78, \xA711",
  K3: "\xA78, \xA711",
  K4: "\xA78, \xA711",
  K5: "\xA78, \xA711",
  H4: "\xA711",
  H5: "\xA711",
  H6: "\xA711",
  H7: "\xA711",
  H8: "\xA711",
  H9: "\xA711",
  M1: "\xA712",
  B8: "\xA72",
  B9: "\xA72",
  A1: "\xA710, \xA711",
  A2: "\xA710, \xA711",
  A3: "\xA710, \xA711"
};
var LAYERS = ["state", "knowledge", "records"];
var STATUSES = ["living", "frozen", "record", "archived"];
var PROFILES = ["minimal", "standard", "full"];

class Project {
  root;
  findings;
  trackedSet;
  constructor(root, findings = []) {
    this.root = root;
    this.findings = findings;
  }
  tracked() {
    if (this.trackedSet !== undefined)
      return this.trackedSet;
    let set = null;
    if (existsSync(join(this.root, ".git"))) {
      try {
        const r = Bun.spawnSync(["git", "-C", this.root, "ls-files", "-z"]);
        const list = r.exitCode === 0 ? r.stdout.toString().split("\x00").filter(Boolean) : [];
        if (list.length)
          set = new Set(list);
      } catch {}
    }
    return this.trackedSet = set;
  }
  visible(rel) {
    const t = this.tracked();
    return !t || t.has(rel.replace(/^\.\//, ""));
  }
  seen(rel) {
    return this.exists(rel) && this.visible(rel);
  }
  path(rel) {
    return join(this.root, rel);
  }
  exists(rel) {
    return existsSync(this.path(rel));
  }
  present(rel) {
    try {
      lstatSync(this.path(rel));
      return true;
    } catch {
      return false;
    }
  }
  dangling(rel) {
    return this.present(rel) && !this.exists(rel);
  }
  read(rel) {
    return this.exists(rel) ? readFileSync(this.path(rel), "utf8") : "";
  }
  lines(rel) {
    return countLines(this.read(rel));
  }
  add(file, line, rule, level, msg) {
    this.findings.push({ file, line, rule, level, msg });
  }
  walk(rel, skip = new Set) {
    const abs = this.path(rel);
    if (!existsSync(abs) || !statSync(abs).isDirectory())
      return [];
    return readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
      const p = join(rel, e.name);
      if (e.isDirectory())
        return e.name.startsWith(".") && e.name !== ".claude" || skip.has(e.name) ? [] : this.walk(p, skip);
      return this.visible(p) ? [p] : [];
    });
  }
}
var inert = (rel) => /^docs\/(_archive|records)\//.test(rel);
function countLines(text) {
  if (text === "")
    return 0;
  const n = text.split(`
`).length;
  return text.endsWith(`
`) ? n - 1 : n;
}
function parseHeader(text) {
  const lines = text.split(`
`);
  for (let i = 0;i < Math.min(lines.length, 12); i++) {
    const m = lines[i].match(/^<!--\s*((?:layer|mandate):.*?)\s*-->/);
    if (!m)
      continue;
    const fields = {};
    for (const part of m[1].split("\xB7")) {
      const kv = part.trim().match(/^([a-z]+):\s*(.*)$/i);
      if (kv)
        fields[kv[1].toLowerCase()] = kv[2].trim();
    }
    return { fields, line: i + 1 };
  }
  return null;
}
function readDeclaration(p) {
  const docsText = p.read("docs/README.md");
  const kv = parseDeclLine(docsText);
  const f = parseHeader(p.read("AGENTS.md"))?.fields ?? {};
  const agentsProfile = f.profile?.toLowerCase();
  const docsProfile = kv?.profile;
  const flag = (a) => a === "yes" || a === "no" ? a : undefined;
  const lc = (a) => a?.toLowerCase();
  return {
    profile: docsProfile ?? agentsProfile,
    version: kv?.version ?? f.mandate,
    source: kv ? "docs/README.md" : "AGENTS.md",
    ui: flag(kv?.ui ?? lc(f.ui)),
    db: flag(kv?.db ?? lc(f.db)),
    agentsProfile,
    docsProfile,
    docsUi: flag(kv?.ui),
    docsDb: flag(kv?.db),
    agentsUi: flag(lc(f.ui)),
    agentsDb: flag(lc(f.db)),
    docsMalformed: !kv && docsText !== ""
  };
}
function parseDeclLine(text) {
  for (const line of text.split(`
`)) {
    if (!/^\s*harness:\s*mandate\s/i.test(line))
      continue;
    const kv = {};
    for (const part of line.split(/[\u00B7|,]/)) {
      const m = part.trim().match(/^([a-z]+):\s*(.*)$/i);
      if (m)
        kv[m[1].toLowerCase()] = m[2].trim();
    }
    const version = kv.harness?.match(/^mandate\s+(\S+)/i)?.[1];
    if (!version || !kv.profile)
      return null;
    return { version, profile: kv.profile.toLowerCase().split(/\s/)[0], ui: kv.ui?.toLowerCase(), db: kv.db?.toLowerCase() };
  }
  return null;
}

// scripts/lib/structure.ts
import { readFileSync as readFileSync2, existsSync as existsSync2 } from "fs";
import { join as join2 } from "path";

// scripts/lib/declared.ts
var stripComments = (s) => s.replace(/<!--.*?-->/g, "");
var splitTop = (s) => {
  const out = [];
  let d = 0, cur = "";
  for (const c of s) {
    if (c === "(")
      d++;
    if (c === ")")
      d--;
    if (c === "," && d <= 0) {
      out.push(cur);
      cur = "";
    } else
      cur += c;
  }
  return [...out, cur];
};
var entries = (p, key) => p.read("docs/workflow.md").split(`
`).flatMap((l) => {
  const m = stripComments(l).match(new RegExp(`^\\s*(?:[-*]\\s+)?${key}:\\s*(.*)$`, "i"));
  return m ? splitTop(m[1].trim().replace(/^\[(.*)\]$/, "$1")).map((s) => s.trim()).filter((s) => s && !/[<>]/.test(s)) : [];
});
var globRe = (g) => {
  const body = g.replace(/^\.\//, "").replace(/\/\*\*$/, "/\x01").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/?/g, "\x00").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\0/g, "(?:.*/)?").replace(/\u0001/g, ".+");
  return new RegExp("^" + body + "$");
};
function pinnedRecords(p) {
  return entries(p, "pinned-records").map(globRe);
}
function exampleDirs(p) {
  return entries(p, "examples").map((d) => d.replace(/^\.\//, "").replace(/\/+$/, ""));
}
var inExample = (dirs, rel) => dirs.some((d) => rel.startsWith(d + "/"));
function declaredGenerated(p) {
  return entries(p, "generated").flatMap((e) => {
    const m = e.match(/^(\S+?)(?:\s*\(\s*source:\s*([^)]+?)\s*\))?$/);
    return m ? [{ file: m[1].replace(/^\.\//, ""), source: m[2]?.replace(/^\.\//, "") }] : [];
  });
}
function listedPinned(p, rel) {
  let on = false;
  for (const l of p.read("docs/README.md").split(`
`)) {
    if (/^#{1,6}\s/.test(l))
      on = /frozen and pinned/i.test(l);
    else if (on && (l.includes(rel) || (l.match(/[^\s`'"()|,\[\]]*\*[^\s`'"()|,\[\]]*/g) ?? []).some((g) => globRe(g.replace(/[.;:]+$/, "")).test(rel))))
      return true;
  }
  return false;
}

// scripts/lib/structure.ts
var MINIMAL = ["README.md", "AGENTS.md", "CLAUDE.md", "STATE.md"];
var STANDARD = [
  "CHANGELOG.md",
  "docs/README.md",
  "docs/OWNER-QUEUE.md",
  "docs/roadmap.md",
  "docs/workflow.md",
  "docs/inbox.md",
  "docs/lessons.md",
  "docs/product/brief.md",
  "docs/architecture/overview.md",
  "docs/decisions/",
  "docs/slices/",
  "docs/records/",
  ".claude/"
];
var FULL = ["docs/architecture/code-map.md", "docs/runbooks/"];
var UI_FILES = { minimal: [], standard: ["DESIGN.md"], full: ["DESIGN.md", "docs/product/flows.md", "docs/design/"] };
var DB_FILES = { minimal: [], standard: ["docs/architecture/schema.md"], full: ["docs/architecture/schema.md"] };
var RETIRED = ["HANDOVER.md", "workflow-state.md", "AGENT_TEAM.md", "risky_areas.md", "GATES.md", "docs/backlog.md"];
function required(profile, ui, db) {
  const set = [...MINIMAL, ...profile === "minimal" ? [] : STANDARD, ...profile === "full" ? FULL : []];
  return [...set, ...ui === "yes" ? UI_FILES[profile] : [], ...db === "yes" ? DB_FILES[profile] : []];
}
function layerFor(rel) {
  if (/^docs\/(OWNER-QUEUE|roadmap|inbox)\.md$/.test(rel))
    return "state";
  if (/^docs\/slices\/.*\/gates\.md$/.test(rel))
    return "records";
  if (rel === "STATE.md")
    return "state";
  if (rel === "CHANGELOG.md")
    return "records";
  return "knowledge";
}
function structure(p) {
  const dec = readDeclaration(p);
  const known = (t) => !!t && PROFILES.includes(t);
  let profile = "minimal";
  if (!dec.profile)
    p.add(dec.source, 1, "S8", "FAIL", "no profile declared (docs/README.md declaration line, or the AGENTS.md header at Minimal)");
  else if (!known(dec.profile))
    p.add(dec.source, 1, "S6", "FAIL", `profile must be one of ${PROFILES.join(", ")} (got "${dec.profile}")`);
  else
    profile = dec.profile;
  if (dec.docsProfile && dec.agentsProfile && dec.docsProfile !== dec.agentsProfile)
    p.add("docs/README.md", 1, "S7", "FAIL", `profile "${dec.docsProfile}" here but "${dec.agentsProfile}" in the AGENTS.md header`);
  for (const [k, a, b] of [["UI", dec.docsUi, dec.agentsUi], ["DB", dec.docsDb, dec.agentsDb]])
    if (a && b && a !== b)
      p.add("docs/README.md", 1, "S7", "FAIL", `${k} "${a}" here but "${b}" in the AGENTS.md header`);
  if (dec.docsMalformed && dec.agentsProfile && dec.agentsProfile !== "minimal")
    p.add("docs/README.md", 1, "S6", "FAIL", "declaration line missing or malformed (Harness: mandate X \xB7 Profile: Y \xB7 UI: yes|no \xB7 DB: yes|no)");
  for (const f of required(profile, dec.ui, dec.db)) {
    if (!p.exists(f.replace(/\/$/, "")))
      p.add(f, 1, "S1", "FAIL", `required at ${profile} profile${/DESIGN|flows|design\/|schema/.test(f) ? " with this UI/DB declaration" : ""} but missing`);
  }
  if (profile !== "minimal") {
    for (const [k, v] of [["UI", dec.ui], ["DB", dec.db]])
      if (v !== "yes" && v !== "no")
        p.add(dec.source, 1, "S1", "WARN", `${k}: yes|no not declared`);
  }
  if (!p.exists("LICENSE"))
    p.add("LICENSE", 1, "S1", "WARN", "LICENSE missing (required if the repo is public; visibility is not machine-readable)");
  for (const r of RETIRED)
    if (p.seen(r))
      p.add(r, 1, "S2", "FAIL", "retired path (HARNESS.md \xA72 'Not in the map')");
  const ver = dec.version?.match(/^(\d+)\.(\d+)\.\d+$/);
  const vfile = process.env.MANDATE_VERSION_FILE ?? (EMBEDDED_VERSION ? "" : join2(import.meta.dir, "../../VERSION"));
  const plugin = EMBEDDED_VERSION && !process.env.MANDATE_VERSION_FILE ? EMBEDDED_VERSION.match(/^(\d+)\.(\d+)\./) : existsSync2(vfile) ? readFileSync2(vfile, "utf8").trim().match(/^(\d+)\.(\d+)\./) : null;
  if (!ver)
    p.add(dec.source, 1, "S5", "FAIL", `Mandate version missing or not x.y.z (got "${dec.version ?? ""}")`);
  else if (!plugin)
    p.add(dec.source, 1, "S5", "FAIL", "plugin VERSION file missing or unreadable; cannot compare");
  else if (ver[1] !== plugin[1] || Math.abs(+ver[2] - +plugin[2]) > 1)
    p.add(dec.source, 1, "S5", "FAIL", `Mandate ${dec.version} is more than one minor from the plugin (${plugin[1]}.${plugin[2]})`);
  if (p.exists(".mandate/mandate-check.mjs")) {
    const head = p.read(".mandate/mandate-check.mjs").split(`
`).slice(0, 5).join(`
`);
    const bv = head.match(/^\/\/ mandate-check-version:\s*(\d+)\.(\d+)\.\d+\s*$/m);
    if (!bv)
      p.add(".mandate/mandate-check.mjs", 1, "S9", "FAIL", "vendored bundle has no `// mandate-check-version: x.y.z` comment in its first lines");
    else if (!ver)
      p.add(".mandate/mandate-check.mjs", 1, "S9", "FAIL", "cannot compare the vendored bundle: declared Mandate version missing or not x.y.z");
    else if (bv[1] !== ver[1] || Math.abs(+bv[2] - +ver[2]) > 1)
      p.add(".mandate/mandate-check.mjs", 1, "S9", "FAIL", `vendored bundle ${bv[0].match(/\d+\.\d+\.\d+/)[0]} is more than one minor from the declared Mandate version ${dec.version}; recopy dist/mandate-check.mjs`);
    vendoredBeside(p, bv?.[0].match(/\d+\.\d+\.\d+/)[0]);
  }
  const hdrFiles = ["AGENTS.md", "STATE.md", "DESIGN.md", "CLAUDE.md", "CHANGELOG.md"].filter((f) => p.seen(f));
  const pinned = pinnedRecords(p), examples = exampleDirs(p);
  for (const rel of [...hdrFiles, ...p.walk("docs").filter((f) => f.endsWith(".md"))]) {
    if (/^docs\/(records|_archive)\//.test(rel) || /\/_/.test(rel) || inExample(examples, rel))
      continue;
    const h = parseHeader(p.read(rel));
    const isRoot = !rel.includes("/");
    if (!h) {
      if (!isRoot || rel === "AGENTS.md" || rel === "STATE.md")
        p.add(rel, 1, "S3", "FAIL", "no header comment");
      continue;
    }
    const f = h.fields;
    if (rel === "STATE.md" && !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? "") && !/^verified:\s*\d{4}-\d\d-\d\d/m.test(p.read(rel)))
      p.add(rel, h.line, "S3", "FAIL", "STATE.md needs a `verified: YYYY-MM-DD` line");
    if (rel === "AGENTS.md") {
      if (!f.mandate || !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? ""))
        p.add(rel, h.line, "S3", "FAIL", "header needs mandate and verified (YYYY-MM-DD); profile is checked by S6/S8");
      continue;
    }
    const layer = f.layer?.split(/\s/)[0], status = f.status?.split(/\s/)[0];
    if (!LAYERS.includes(layer) || !STATUSES.includes(status))
      p.add(rel, h.line, "S3", "FAIL", `layer/status invalid (layer=${f.layer}, status=${f.status})`);
    else if (layer !== "records" && rel.startsWith("docs/") && !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? ""))
      p.add(rel, h.line, "S3", "FAIL", "verified date missing or not YYYY-MM-DD");
    const want = layerFor(rel);
    const pinnedOk = layer === "records" && pinned.some((re) => re.test(rel)) && listedPinned(p, rel);
    if (want && layer && layer !== want && !pinnedOk)
      p.add(rel, h.line, "S4", "FAIL", `layer "${layer}" does not match its place (expected ${want})`);
  }
}
function vendoredBeside(p, bundle) {
  const copies = [
    [".mandate/RULES.md", /^<!-- mandate-rules-version:\s*(\d+\.\d+\.\d+)\s*-->\s*$/m],
    [".mandate/gate-check.mjs", /^\/\/ gate-check-version:\s*(\d+\.\d+\.\d+)\s*$/m]
  ];
  for (const [f, re] of copies) {
    if (!p.exists(f)) {
      p.add(f, 1, "S9", "FAIL", `${f} missing beside the vendored bundle; copy the four files of dist/ into .mandate/ together`);
      continue;
    }
    const v = p.read(f).split(`
`).slice(0, 5).join(`
`).match(re)?.[1];
    if (!v)
      p.add(f, 1, "S9", "FAIL", `${f} has no version line in its first lines`);
    else if (bundle && v !== bundle)
      p.add(f, 1, "S9", "FAIL", `${f} is ${v} but the vendored bundle is ${bundle}; copy the four files of dist/ into .mandate/ together`);
  }
  if (p.exists("AGENTS.md") && !p.read("AGENTS.md").includes(".mandate/RULES.md"))
    p.add("AGENTS.md", 1, "S9", "WARN", "AGENTS.md does not point to .mandate/RULES.md, Mandate's rules in one page (section 7)");
}

// scripts/lib/budgets.ts
import { statSync as statSync2 } from "fs";

// scripts/lib/git.ts
function git(p) {
  if (!p.exists(".git"))
    return null;
  const run = (...a) => {
    const r = Bun.spawnSync(["git", "-C", p.root, ...a]);
    return r.exitCode === 0 ? r.stdout.toString().trim() : null;
  };
  return {
    commitExists: (h) => run("cat-file", "-e", `${h}^{commit}`) !== null,
    behind: (h) => {
      const heads = (run("for-each-ref", "--format=%(symref)", "refs/remotes/*/HEAD") ?? "").split(`
`).filter(Boolean);
      const def = ["refs/remotes/origin/main", "refs/remotes/backup/main", ...heads].find((r) => run("rev-parse", "--verify", "-q", `${r}^{commit}`) !== null);
      const n = run("rev-list", "--count", `${h}..${def ?? "HEAD"}`);
      return n === null ? null : Number(n);
    },
    headDate: () => run("log", "-1", "--format=%cs"),
    headMessage: () => run("log", "-1", "--format=%s")
  };
}

// scripts/lib/budgets.ts
var FILE_BUDGETS = [
  [/^AGENTS\.md$/, 150],
  [/^CLAUDE\.md$/, 20],
  [/^STATE\.md$/, 80],
  [/^DESIGN\.md$/, 200],
  [/^docs\/README\.md$/, 100],
  [/^docs\/OWNER-QUEUE\.md$/, 80],
  [/^docs\/roadmap\.md$/, 30],
  [/^docs\/workflow\.md$/, 120],
  [/^docs\/product\/brief\.md$/, 200],
  [/^docs\/architecture\/overview\.md$/, 300],
  [/^docs\/decisions\/\d{4}-.*\.md$/, 80],
  [/^docs\/design\/ux-writing\.md$/, 150],
  [/^docs\/slices\/[^_][^/]*\/brief\.md$/, 200],
  [/^docs\/slices\/[^_][^/]*\/spec\.md$/, 300],
  [/^docs\/slices\/[^_][^/]*\/plan\.md$/, 200],
  [/^docs\/slices\/[^_][^/]*\/tasks\.md$/, 150],
  [/^docs\/slices\/[^_][^/]*\/epic\.md$/, 150]
];
var READ_FIRST_FAIL_FROM = "2026-12-14";
var AGENTS_SECTIONS = { "1": 5, "2": 15, "3": 8, "4": 15, "5": 10, "6": 25, "7": 10, "8": 15 };
var STATE_SECTIONS = { now: 15, next: 10, blocked: 10, "direction in force": 10, "owner items": 15, measurements: 10 };
var BRIEF_SECTIONS = {
  "who it is for": 20,
  "the job and the promise": 20,
  "how it earns its keep": 15,
  "non-goals": 20,
  constraints: 20,
  "success measures": 15,
  "bets in force": 20,
  glossary: 30
};
var OVERVIEW_SECTIONS = {
  "what it is": 10,
  "system context": 30,
  containers: 50,
  "key runtime flows": 60,
  data: 20,
  "cross-cutting": 50,
  "environments and deploy path": 30,
  "constraints and debts": 30,
  "code map": 5
};
function sections(text, key) {
  const out = [];
  const unclosed = [];
  const lines = text.split(`
`);
  let cur = null;
  let fence = null;
  let broken = false;
  lines.forEach((l, i) => {
    const f = l.match(/^ {0,3}(```|~~~)/)?.[1];
    if (fence !== null && broken && /^## /.test(l))
      fence = null;
    else if (f && (fence === null || fence === f)) {
      if (fence)
        fence = null;
      else {
        fence = f;
        broken = !lines.slice(i + 1).some((x) => new RegExp(`^ {0,3}${f}`).test(x));
        if (broken)
          unclosed.push(i + 1);
      }
    }
    if (fence === null && !f && /^#{1,2} /.test(l)) {
      const k = /^## /.test(l) ? key(l.slice(3).trim()) : null;
      cur = k ? { key: k, line: i + 1, n: 0 } : null;
      if (cur)
        out.push(cur);
    } else if (cur && l.trim())
      cur.n++;
  });
  return { out, unclosed };
}
function checkSections(p, file, rule, budgets, key) {
  const { out, unclosed } = sections(p.read(file), key);
  for (const line of unclosed)
    p.add(file, line, "B7", "WARN", "unclosed code fence; section budgets read it as closed at the next ## heading");
  for (const s of out)
    if (s.n > budgets[s.key])
      p.add(file, s.line, rule, "FAIL", `section "${s.key}" has ${s.n} lines, budget ${budgets[s.key]}`);
}
var byPrefix = (b) => (h) => Object.keys(b).find((k) => h.toLowerCase().startsWith(k)) ?? null;
function budgets(p, chainClock = () => new Date) {
  for (const f of ["AGENTS.md", "CLAUDE.md", "STATE.md", "DESIGN.md", ...p.walk("docs").filter((x) => x.endsWith(".md"))]) {
    const hit = FILE_BUDGETS.find(([re]) => re.test(f));
    if (hit && p.lines(f) > hit[1])
      p.add(f, hit[1] + 1, "B1", "FAIL", `${p.lines(f)} lines, budget ${hit[1]}`);
  }
  if (p.exists("AGENTS.md")) {
    checkSections(p, "AGENTS.md", "B2", AGENTS_SECTIONS, (h) => h.match(/^(\d)\./)?.[1] ?? null);
    const head = p.read("AGENTS.md").split(`
`).slice(1).findIndex((l) => l.startsWith("## "));
    const hdr = p.read("AGENTS.md").split(`
`).slice(1, head < 0 ? undefined : head + 1).filter((l) => l.trim()).length;
    if (hdr > 3)
      p.add("AGENTS.md", 2, "B2", "FAIL", `header comment has ${hdr} lines, budget 3`);
  }
  checkSections(p, "STATE.md", "B3", STATE_SECTIONS, byPrefix(STATE_SECTIONS));
  checkSections(p, "docs/product/brief.md", "B6", BRIEF_SECTIONS, byPrefix(BRIEF_SECTIONS));
  checkSections(p, "docs/architecture/overview.md", "B6", OVERVIEW_SECTIONS, byPrefix(OVERVIEW_SECTIONS));
  const unscoped = p.walk(".claude/rules").filter((f) => f.endsWith(".md") && !f.endsWith("README.md")).filter((f) => !/^paths:/m.test(p.read(f).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? ""));
  const ruleLines = unscoped.reduce((n, f) => n + p.lines(f), 0);
  if (ruleLines > 50)
    p.add(".claude/rules", 1, "B4", "FAIL", `unscoped rules total ${ruleLines} lines, budget 50`);
  const slice = currentSlice(p);
  const chainFiles = ["AGENTS.md", "CLAUDE.md", "STATE.md", "docs/README.md", ...slice ? [slice] : [], ...unscoped];
  const chain = chainFiles.filter((f) => !unscoped.includes(f)).reduce((n, f) => n + p.lines(f), ruleLines);
  if (chain > 600)
    p.add("AGENTS.md", 1, "B5", "FAIL", `read-first chain is ${chain} lines, budget 600${slice ? ` (current slice ${slice.split("/")[2]})` : ""}`);
  const chainAsOf = git(p)?.headDate() ?? chainClock().toISOString().slice(0, 10);
  const chainLevel = chainAsOf >= READ_FIRST_FAIL_FROM ? "FAIL" : "WARN";
  const chainWhen = chainLevel === "WARN" ? `; it fails from ${READ_FIRST_FAIL_FROM}` : "";
  let words = 0;
  for (const f of chainFiles.filter((x) => p.exists(x))) {
    const text = p.read(f);
    words += text.split(/\s+/).filter(Boolean).length;
    text.split(`
`).forEach((l, i) => {
      const n = [...l].length;
      if (n > 600)
        p.add(f, i + 1, "B8", chainLevel, `line of ${n} characters in a read-first file, budget 600${chainWhen}`);
    });
  }
  if (words > 6000)
    p.add("AGENTS.md", 1, "B9", chainLevel, `read-first chain is ${words} words, budget 6,000${chainWhen}`);
}
function currentSlice(p) {
  const dirs = p.walk("docs/slices").map((f) => f.split("/")[2]).filter((d, i, a) => !d.startsWith("_") && a.indexOf(d) === i).filter((d) => p.exists(`docs/slices/${d}/brief.md`));
  const m = (d) => statSync2(p.path(`docs/slices/${d}`)).mtimeMs;
  const num = (d) => parseInt(d.match(/^\d+/)?.[0] ?? "-1", 10);
  dirs.sort((a, b) => m(b) - m(a) || num(b) - num(a) || (a < b ? 1 : -1));
  return dirs[0] ? `docs/slices/${dirs[0]}/brief.md` : null;
}

// scripts/lib/links.ts
import { dirname, join as join3, normalize } from "path";

// scripts/lib/onehome.ts
import { readdirSync as readdirSync2 } from "fs";
function prose(text) {
  let fence = false;
  return text.split(`
`).map((t, i) => ({ t, n: i + 1 })).filter(({ t }) => {
    if (/^ {0,3}(```|~~~)/.test(t)) {
      fence = !fence;
      return false;
    }
    return !fence;
  });
}
var ROADMAP = "docs/roadmap.md";
function onehome(p) {
  const md = [...readdirSync2(p.root).filter((f) => f.endsWith(".md") && p.visible(f)), ...p.walk("docs").filter((f) => f.endsWith(".md"))];
  const examples = exampleDirs(p);
  for (const rel of md) {
    if (rel === "STATE.md" || rel === ROADMAP || inert(rel) || inExample(examples, rel))
      continue;
    const hit = prose(p.read(rel)).find(({ t }) => /^##\s+Now\s*$/i.test(t));
    if (hit)
      p.add(rel, hit.n, "O1", "FAIL", 'a second "## Now" heading; current state has a single source of truth, STATE.md');
  }
  if (p.exists("docs/roadmap.md")) {
    const text = p.read("docs/roadmap.md");
    const hdr = parseHeader(text)?.line;
    for (const { t, n } of prose(text))
      if (n !== hdr && (/^Status:/i.test(t) || /verified:/i.test(t))) {
        p.add("docs/roadmap.md", n, "O2", "FAIL", "status prose in the roadmap; the roadmap holds direction, status lives in STATE.md");
        break;
      }
  }
  for (const rel of p.walk("docs/slices").filter((f) => /\/(spec|plan)\.md$/.test(f))) {
    const hit = prose(p.read(rel)).find(({ t }) => /^(VERDICT|COUNCIL):/.test(t));
    if (hit)
      p.add(rel, hit.n, "O3", "FAIL", "verdict or council text in a spec or plan; reviews are records under docs/records/");
  }
}

// scripts/lib/links.ts
var LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^)]*["'])?\s*\)/g;
var slug = (h) => h.trim().toLowerCase().replace(/[`*_~]/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-");
function anchors(text) {
  const seen = new Map, out = new Set;
  for (const { t } of prose(text)) {
    const m = t.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
    if (!m)
      continue;
    const s = slug(m[1]), n = seen.get(s) ?? 0;
    seen.set(s, n + 1);
    out.add(n ? `${s}-${n}` : s);
  }
  return out;
}
function links(p, files) {
  for (const rel of files) {
    const level = inert(rel) ? "WARN" : "FAIL";
    for (const { t, n } of prose(p.read(rel))) {
      for (const m of t.replace(/`[^`]*`/g, "").matchAll(LINK)) {
        const [path, frag] = m[1].split("#");
        if (/^[a-z][a-z0-9+.-]*:/i.test(m[1]) || m[1].startsWith("/") || !path && !frag)
          continue;
        const target = path ? normalize(join3(dirname(rel), decodeURI(path.split("?")[0]))) : rel;
        if (target.startsWith("..") || !p.exists(target)) {
          p.add(rel, n, "H2", level, `dead link: ${m[1]} (no such file)`);
          continue;
        }
        if (frag && target.endsWith(".md") && !anchors(p.read(target)).has(frag.toLowerCase()))
          p.add(rel, n, "H2", level, `dead link: ${m[1]} (no heading "${frag}" in ${target})`);
      }
    }
  }
}

// scripts/lib/mdfiles.ts
import { closeSync, openSync, readSync } from "fs";
var SKIP = new Set(["node_modules", "dist", "fixtures"]);
var BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|mp4|mov)$/i;
var TEXT = /\.(md|markdown|mdx|txt|text|rst|adoc|csv|tsv|json|jsonc|json5|ya?ml|toml|ini|cfg|conf|env|xml|html?|css|scss|sass|less|svg|sql|graphql|prisma|ts|tsx|mts|cts|js|jsx|mjs|cjs|vue|svelte|astro|sh|bash|zsh|fish|ps1|py|rb|go|rs|java|kt|kts|swift|m|mm|c|h|cc|cpp|hpp|cs|php|pl|lua|dart|ex|exs|erl|hs|scala|clj|r|gradle|properties|lock|log|patch|diff|tf|hcl|dockerfile|gitignore|gitattributes|editorconfig)$/i;
function repoFiles(p, kind = "hygiene") {
  if (kind === "text") {
    const t = p.tracked();
    const list = t ? [...t] : p.walk(".", new Set(["node_modules", "dist"])).map((f) => f.replace(/^\.\//, ""));
    return list.filter((f) => TEXT.test(f) ? readable(p, f) : textual(p, f));
  }
  if (p.exists(".git")) {
    const r = Bun.spawnSync(["git", "-C", p.root, "ls-files", "-z", "--", "*.md", ".github/**", ".claude/**"]);
    const list = r.exitCode === 0 ? r.stdout.toString().split("\x00").filter(Boolean) : [];
    if (list.length)
      return list.filter((f) => p.exists(f) && !f.startsWith("scripts/fixtures/")).filter((f) => !BINARY.test(f));
  }
  const root = p.walk(".", SKIP).map((f) => f.replace(/^\.\//, ""));
  const dotted = [".github", ".claude"].flatMap((d) => p.walk(d, SKIP));
  return [...new Set([...root.filter((f) => f.endsWith(".md")), ...dotted])].filter((f) => !BINARY.test(f));
}
function head(p, rel) {
  let fd;
  try {
    fd = openSync(p.path(rel), "r");
    const buf = Buffer.alloc(8000);
    return buf.subarray(0, readSync(fd, buf, 0, 8000, 0));
  } catch {
    return null;
  } finally {
    if (fd !== undefined)
      closeSync(fd);
  }
}
var readable = (p, rel) => head(p, rel) !== null;
function textual(p, rel) {
  const b = head(p, rel);
  return b !== null && !b.includes(0);
}

// scripts/lib/gen-common.ts
function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m)
    return { fm: {}, body: text };
  const fm = {};
  for (const l of m[1].split(`
`)) {
    const kv = l.match(/^([A-Za-z-]+):\s*(.*)$/);
    if (kv)
      fm[kv[1].toLowerCase()] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return { fm, body: m[2] };
}

// scripts/lib/decision-index.ts
function decisionRows(files) {
  return files.filter((f) => /^\d+-.*\.md$/.test(f.name)).map((f) => {
    const { fm, body } = frontmatter(f.text);
    const title = body.match(/^# (.+)$/m)?.[1].trim() ?? f.name.replace(/\.md$/, "");
    return { no: f.name.match(/^\d+/)[0], title, status: fm.status ?? "unknown", date: fm.date ?? "" };
  }).sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no));
}

// scripts/lib/generated.ts
var GENERATED = ["docs/architecture/schema.md", "docs/architecture/code-map.md"];
var SOURCES = ["drizzle/**", "supabase/migrations/**", "prisma/schema.prisma", "migrations/**"];
function generated(p) {
  const run = (...a) => {
    const r = Bun.spawnSync(["git", "-C", p.root, ...a]);
    return r.exitCode === 0 ? r.stdout.toString().trim() : "";
  };
  const docs = [...GENERATED.map((file) => ({ file, source: undefined })), ...declaredGenerated(p).filter((d) => !GENERATED.includes(d.file))];
  for (const { file: rel, source } of docs.filter((d) => p.exists(d.file))) {
    const h = parseHeader(p.read(rel));
    const gen = h?.fields.generated?.match(/@\s*([0-9a-f]{7,40})\b/i);
    if (!h?.fields.generated || !gen) {
      p.add(rel, h?.line ?? 1, "K4", "FAIL", "generated document has no `generated: <source> @ <commit>` header");
      continue;
    }
    if (!p.exists(".git"))
      continue;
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

// scripts/lib/technical.ts
var STATUSES2 = ["proposed", "accepted", "rejected", "deprecated", "superseded"];
var ISO = /^\d{4}-\d\d-\d\d$/;
var EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
var NAME_PAIR = /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/;
var RUNBOOK_SECTIONS = [
  ["When to use", /^when to use/i],
  ["Preconditions", /^preconditions/i],
  ["Steps", /^steps/i],
  ["Verification", /^verification/i],
  ["Rollback", /^rollback/i],
  ["Last run", /^last run/i]
];
var today = () => process.env.MANDATE_GEN_DATE ?? new Date().toISOString().slice(0, 10);
var days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
function ownerNames(p) {
  const m = p.read("docs/workflow.md").match(/owner-names:\s*\[([^\]]*)\]/i);
  return (m?.[1] ?? "").split(",").map((s) => s.trim()).filter((s) => s && !/[<>]/.test(s));
}
function publicEmails(p) {
  const m = p.read("docs/workflow.md").match(/public-emails:\s*\[([^\]]*)\]/i);
  return new Set((m?.[1] ?? "").split(",").map((s) => s.trim().toLowerCase()).filter((s) => s && !/[<>]/.test(s)));
}
var phoneKey = (s) => s.replace(/[\s-]/g, "");
function publicPhones(p) {
  const m = p.read("docs/workflow.md").match(/public-phones:\s*\[([^\]]*)\]/i);
  return new Set((m?.[1] ?? "").split(",").map((s) => s.trim()).filter((s) => s && !/[<>]/.test(s)).map(phoneKey));
}
var wordRe = (names) => new RegExp(`(?<![\\w])(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\w])`, "i");
function technical(p) {
  const dir = p.walk("docs/decisions").filter((f) => /\/\d+-[^/]*\.md$/.test(f));
  const names = ownerNames(p);
  for (const rel of dir) {
    const text = p.read(rel);
    if (!/^---\n[\s\S]*?\n---(\n|$)/.test(text)) {
      p.add(rel, 1, "K1", "FAIL", "no YAML frontmatter between `---` lines at the top of the file");
      continue;
    }
    const { fm } = frontmatter(text);
    if (!STATUSES2.includes(fm.status))
      p.add(rel, 2, "K1", "FAIL", `status must be one of ${STATUSES2.join(", ")} (got "${fm.status ?? ""}")`);
    if (!ISO.test(fm.date ?? "") || Number.isNaN(Date.parse(fm.date)))
      p.add(rel, 2, "K1", "FAIL", `date must be ISO YYYY-MM-DD (got "${fm.date ?? ""}")`);
    const dm = fm["decision-makers"];
    if (!dm)
      p.add(rel, 2, "K1", "FAIL", "decision-makers missing; use roles, e.g. `the owner (ruled by owner)`");
    else if (EMAIL.test(dm))
      p.add(rel, 2, "K1", "FAIL", "decision-makers contains an e-mail address; roles only");
    else if (names.length && wordRe(names).test(dm))
      p.add(rel, 2, "K1", "FAIL", "decision-makers contains a declared owner name; roles only");
    else if (NAME_PAIR.test(dm))
      p.add(rel, 2, "K1", "WARN", `decision-makers "${dm}" looks like a person's name; roles only`);
    if (fm.status === "proposed" && ISO.test(fm.date ?? "") && days(fm.date, today()) > 30) {
      const age = `proposed since ${fm.date} (${days(fm.date, today())} days)`;
      if (fm["waits-on"])
        p.add(rel, 2, "K2", "WARN", `${age}, waiting on ${fm["waits-on"]}; accept, reject or deprecate when it lands`);
      else
        p.add(rel, 2, "K2", "FAIL", `${age}; accept, reject or deprecate within 30 days, or declare \`waits-on: <what>\``);
    }
  }
  decisionIndex(p, dir);
  generated(p);
  for (const rel of p.walk("docs/runbooks").filter((f) => f.endsWith(".md"))) {
    const heads = p.read(rel).split(`
`).filter((l) => /^##\s/.test(l)).map((l) => l.replace(/^##\s+/, ""));
    const missing = RUNBOOK_SECTIONS.filter(([, re]) => !heads.some((h) => re.test(h))).map(([n]) => n);
    if (missing.length)
      p.add(rel, 1, "K5", "FAIL", `runbook is missing section(s): ${missing.join(", ")}`);
  }
}
function decisionIndex(p, files) {
  const lines = p.read("docs/README.md").split(`
`);
  const at = lines.findIndex((l) => l.trim() === "<!-- gen-decision-index -->");
  if (!p.exists("docs/README.md") || at < 0 && !files.length)
    return;
  if (at < 0) {
    p.add("docs/README.md", 1, "K3", "FAIL", "decisions exist but docs/README.md has no `<!-- gen-decision-index -->` block");
    return;
  }
  const rows = (rest) => {
    const out = [];
    for (const l of rest) {
      if (/^#{1,6}\s/.test(l))
        break;
      const c = l.match(/^\|\s*(\d+)\s*\|.*\|\s*([^|]*?)\s*\|\s*[^|]*\|\s*$/);
      if (c)
        out.push(`${c[1]} ${c[2]}`);
    }
    return out;
  };
  const want = decisionRows(files.map((f) => ({ name: f.split("/").pop(), text: p.read(f) }))).map((r) => `${r.no} ${r.status}`);
  const have = rows(lines.slice(at + 1));
  if (want.join(`
`) !== have.join(`
`))
    p.add("docs/README.md", at + 1, "K3", "FAIL", `decision index does not match docs/decisions/ (expected ${want.length} row(s) [${want.join("; ")}], found ${have.length} [${have.join("; ")}]); run gen-decision-index`);
}

// scripts/lib/archive.ts
var clean = (c) => c.trim().replace(/^`|`$/g, "").replace(/^\.\//, "");
function archiveIndex(p) {
  const idx = "docs/_archive/index.md";
  const files = p.walk("docs/_archive").filter((f) => f !== idx);
  if (!files.length && !p.exists(idx))
    return;
  const rows = p.read(idx).split(`
`).map((t, i) => ({ cells: t.split("|").slice(1, -1).map(clean), n: i + 1, t })).filter((r) => /^\s*\|/.test(r.t) && r.cells.length >= 2 && !/^[-: ]+$/.test(r.cells[0]) && !/^original path$/i.test(r.cells[0]));
  const dest = (c) => c.startsWith("docs/_archive/") ? c : `docs/_archive/${c}`;
  const counts = new Map;
  for (const r of rows)
    counts.set(dest(r.cells[1]), (counts.get(dest(r.cells[1])) ?? 0) + 1);
  for (const f of files) {
    const n = counts.get(f) ?? 0;
    if (n !== 1)
      p.add(p.exists(idx) ? idx : f, 1, "H7", "FAIL", `${f} has ${n} row(s) in docs/_archive/index.md; one row per archived file`);
  }
  for (const r of rows)
    if (!p.exists(dest(r.cells[1])))
      p.add(idx, r.n, "H7", "FAIL", `row points at ${r.cells[1]}, which does not exist; no row without a file`);
}

// scripts/lib/hygiene-repo.ts
var EMAIL2 = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
var SECRETS = [
  [/(?<![\w])\d{8,10}:[A-Za-z0-9_-]{35}(?![\w-])/, "Telegram bot token"],
  [/\bsk_live_[A-Za-z0-9]{10,}/, "Stripe live key"],
  [/\bwhsec_[A-Za-z0-9]{10,}/, "Stripe webhook secret"],
  [/\bghp_[A-Za-z0-9]{20,}/, "GitHub token"],
  [/\bxox[bap]-[A-Za-z0-9-]{10,}/, "Slack token"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key id"],
  [/ExponentPushToken\[[A-Za-z0-9_-]{10,}\]/, "Expo push token"],
  [/\beas_[A-Za-z0-9]{20,}/, "Expo access token"],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, "Google API key"],
  [/\bfal_[A-Za-z0-9_-]{20,}/, "fal key"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, "JWT"],
  [/\b[a-z][a-z0-9+.-]*:\/\/([^\s:@\/<>\[\]{}$*]+):([^\s@\/<>\[\]{}$*]+)@([^\s\/]+)/i, "connection string with credentials", (m) => placeholderPassword(m[2]) || placeholderName(m[1]) || placeholderName(m[3]) || reservedHost(m[3])]
];
var placeholderPassword = (pw) => pw.length <= 3 || /^(pass|password|secret|redacted|x{3,}\W*)$/i.test(pw);
var placeholderName = (s) => s.replace(/:\d+$/, "").split(/[.:\-_]/).some((word) => /^(?:fake|example|test)(?:db|user|host|ref|\d+)?$/i.test(word));
function reservedHost(raw) {
  const h = raw.replace(/:\d+$/, "").replace(/[.,;:)'"`\]]+$/, "").toLowerCase();
  return !h.includes(".") || h === "127.0.0.1" || /\.(example|test|invalid|localhost)$/.test(h) || h.startsWith("example.");
}
var PHONE = /(?<![\w.+-])(?:01\d[- ]?\d{3,4}[- ]?\d{4}|\+\d{8,15})(?![\w-]|\.\d)/g;
var shortE164 = (n) => n.startsWith("+") && n.length - 1 < 10;
var HEX64 = /(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])/;
var SECRET_WORD = /secret|token|key|password|webhook|bearer/i;
var HASH_WORD = /sha-?256|sha-?512|hash|checksum|digest/i;
function visibility(p) {
  const line = p.read("docs/README.md").split(`
`).find((l) => /^\s*harness:\s*mandate\s/i.test(l)) ?? "";
  return line.match(/\bvisibility:\s*(public|private)\b/i)?.[1].toLowerCase();
}
var SHARED_DIR = /^(skills|agents|templates)\//;
var startRe = (names) => new RegExp(`(?<![\\w])(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i");
function hygieneRepo(p) {
  const names = ownerNames(p);
  const nameRe = names.length ? wordRe(names) : null;
  const sharedRe = names.length && p.exists(".claude-plugin/plugin.json") ? startRe(names) : null;
  const allowed = publicEmails(p);
  const phones = publicPhones(p);
  const level = visibility(p) === "public" ? "FAIL" : "WARN";
  const priv = visibility(p) === "private", pinned = pinnedRecords(p);
  for (const rel of repoFiles(p)) {
    const lines = p.read(rel).split(`
`);
    let phone = false, mail = false, secret = false, name = false;
    lines.forEach((t, i) => {
      if (!mail) {
        for (const m of t.matchAll(EMAIL2))
          if (!/^example\.com$/i.test(m[1]) && !allowed.has(m[0].toLowerCase()) && !t.slice(0, m.index).split(/\s/).pop().includes("://")) {
            p.add(rel, i + 1, "H4", priv && rel.startsWith("docs/") && pinned.some((re) => re.test(rel)) ? "WARN" : "FAIL", `e-mail address ${m[0]}; use example.com or [redacted], or declare it in docs/workflow.md as "- public-emails: [name@domain]"`);
            mail = true;
            break;
          }
      }
      if (!phone) {
        for (const m of t.matchAll(PHONE))
          if (!shortE164(m[0]) && !phones.has(phoneKey(m[0]))) {
            p.add(rel, i + 1, "H8", "FAIL", `phone number ${m[0]}; write [redacted phone], or declare it in docs/workflow.md as "- public-phones: [number]"`);
            phone = true;
            break;
          }
      }
      if (!secret)
        for (const [re, what, skip] of SECRETS) {
          if ([...t.matchAll(new RegExp(re.source, re.flags + "g"))].some((m) => !skip?.(m))) {
            p.add(rel, i + 1, "H5", "FAIL", `secret-shaped value (${what}); redact it and rotate the secret`);
            secret = true;
            break;
          }
        }
      if (!secret && HEX64.test(t) && SECRET_WORD.test(t) && !HASH_WORD.test(t)) {
        p.add(rel, i + 1, "H5", "FAIL", "secret-shaped value (64-character hex value beside a secret keyword); redact it and rotate the secret, or drop the keyword if it is a plain hash");
        secret = true;
      }
      if (!name && sharedRe && SHARED_DIR.test(rel) && sharedRe.test(t)) {
        p.add(rel, i + 1, "H6", "FAIL", `owner name, or a handle built on it, in a shared plugin file (skills/, agents/ and templates/ reach every project); refer to "the owner"`);
        name = true;
      }
      if (!name && nameRe && !(rel === "docs/workflow.md" && /owner-names:/i.test(t)) && nameRe.test(t)) {
        p.add(rel, i + 1, "H6", level, `owner name found${level === "FAIL" ? " in a public repository" : " (visibility not declared public)"}; refer to "the owner"`);
        name = true;
      }
    });
  }
  archiveIndex(p);
}

// scripts/lib/hygiene.ts
var HOME_PATH = /(?<![\w.\-\/])\/(?:Users|home)\/[^\/\s]+\//;
var ROOT_FILES = ["AGENTS.md", "CLAUDE.md", "STATE.md", "DESIGN.md", "README.md", "CHANGELOG.md"];
function hygiene(p) {
  const docs = p.walk("docs");
  for (const rel of repoFiles(p)) {
    const lines = p.read(rel).split(`
`);
    for (let i = 0;i < lines.length; i++)
      if (HOME_PATH.test(lines[i])) {
        p.add(rel, i + 1, "H1", "FAIL", "absolute home path (/Users/<name>/ or /home/<name>/); use a repo-relative path");
        break;
      }
  }
  links(p, [...ROOT_FILES.filter((f) => p.seen(f)), ...docs].filter((f) => f.endsWith(".md")));
  for (const rel of docs.filter((f) => /^docs\/(records|_archive)\/.*\.md$/.test(f))) {
    const h = parseHeader(p.read(rel));
    if (!h) {
      p.add(rel, 1, "H3", "FAIL", "no header comment on a records or archive file");
      continue;
    }
    const layer = h.fields.layer?.split(/\s/)[0], status = h.fields.status?.split(/\s/)[0];
    if (!LAYERS.includes(layer) || !STATUSES.includes(status))
      p.add(rel, h.line, "H3", "FAIL", `layer/status invalid (layer=${h.fields.layer}, status=${h.fields.status})`);
  }
  hygieneRepo(p);
}

// scripts/lib/entry.ts
var MANIFESTS = ["package.json", "pyproject.toml", "Cargo.toml"];
var SKIP_DIRS = new Set(["node_modules", "fixtures", "templates", "dist", "build", "vendor"]);
var CLAUDE_ONLY = [
  [/(?<![\w\/.\-])\/[a-z][a-z0-9-]*(?![\w\/.\-])/, "a slash command"],
  [/\bhooks?\b(?!\/)/i, "hook"],
  [/\b(Opus|Sonnet|Haiku)\b/, "a Claude model name"],
  [/\bsubagents?\b/i, "subagent"]
];
function numbered(text) {
  const out = [];
  let fence = false;
  text.split(`
`).forEach((l, i) => {
    if (/^ {0,3}(```|~~~)/.test(l))
      fence = !fence;
    const h = !fence && l.match(/^## (\d+)\./);
    if (h)
      out.push({ n: h[1], line: i + 1, body: 0 });
    else if (!fence && /^## /.test(l))
      out.push({ n: "", line: i + 1, body: 0 });
    else if (out.length && l.trim() && !/^<!--.*-->$/.test(l.trim()))
      out[out.length - 1].body++;
  });
  return out;
}
function entry(p) {
  if (p.exists("AGENTS.md")) {
    const text = p.read("AGENTS.md"), secs = numbered(text);
    const got = secs.filter((s) => s.n).map((s) => s.n).join(",");
    if (got !== "1,2,3,4,5,6,7,8")
      p.add("AGENTS.md", 1, "E1", "FAIL", `numbered ## headings must be 1 to 8 in order (got ${got || "none"})`);
    for (const s of secs)
      if (["2", "3", "4", "7"].includes(s.n) && s.body === 0)
        p.add("AGENTS.md", s.line, "E2", "FAIL", `section ${s.n} is empty`);
    const lines = text.split(`
`);
    lines.forEach((l, i) => {
      const hit = CLAUDE_ONLY.find(([re]) => re.test(l));
      if (hit)
        p.add("AGENTS.md", i + 1, "E3", "FAIL", `Claude-only term (${hit[1]}); move it to CLAUDE.md or .claude/rules/`);
    });
    const at = lines.findIndex((l) => /^- Full verification/.test(l));
    if (at < 0)
      p.add("AGENTS.md", 1, "E6", "FAIL", 'section 2 has no "Full verification" line');
    else {
      const n = (lines[at].match(/`[^`]+`/g) ?? []).length;
      if (n !== 1)
        p.add("AGENTS.md", at + 1, "E6", "FAIL", `"Full verification" line must hold exactly one backtick-quoted command (found ${n})`);
    }
  }
  if (p.exists("CLAUDE.md") && p.read("CLAUDE.md").split(`
`)[0].trim() !== "@AGENTS.md")
    p.add("CLAUDE.md", 1, "E4", "FAIL", "first line must be @AGENTS.md (the 20-line cap is rule B1)");
  for (const rel of nested(p)) {
    const dir = rel.slice(0, -"/AGENTS.md".length);
    if (!MANIFESTS.some((m) => p.exists(`${dir}/${m}`)))
      p.add(rel, 1, "E5", "FAIL", `nested AGENTS.md only in a package folder (${MANIFESTS.join(", ")}); ${dir} has none`);
    else if (p.lines(rel) > 40)
      p.add(rel, 41, "E5", "FAIL", `${p.lines(rel)} lines, nested AGENTS.md budget 40`);
  }
}
var nested = (p) => {
  const ex = exampleDirs(p);
  return p.walk(".", SKIP_DIRS).filter((f) => f.endsWith("/AGENTS.md") && !inert(f) && !inExample(ex, f));
};

// scripts/lib/state.ts
var VERIFIED = /^verified:\s*(\d{4}-\d\d-\d\d) at ([0-9a-f]{7,40}) by (\S.*?)\s*(?:<!--.*)?$/;
var days2 = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
function state(p) {
  const g = git(p);
  if (p.exists("STATE.md")) {
    const lines = p.read("STATE.md").split(`
`);
    const at = lines.findIndex((l) => /^verified:/.test(l));
    const m = at >= 0 ? lines[at].match(VERIFIED) : null;
    if (!m)
      p.add("STATE.md", at + 1 || 1, "ST1", "FAIL", "verified line must read `verified: YYYY-MM-DD at <7-40 hex commit> by <evidence>`");
    else if (g) {
      const behind = g.commitExists(m[2]) ? g.behind(m[2]) : null;
      if (behind === null)
        p.add("STATE.md", at + 1, "ST2", "FAIL", `commit ${m[2]} is not in this repository`);
      else if (behind > 20)
        p.add("STATE.md", at + 1, "ST2", "FAIL", `verified commit is ${behind} commits behind the default branch (limit 20)`);
      const head2 = g.headDate();
      if (head2 && days2(m[1], head2) > 14)
        p.add("STATE.md", at + 1, "ST3", "FAIL", `verified ${m[1]} is ${days2(m[1], head2)} days behind HEAD (${head2}); limit 14`);
    }
    const profile = readDeclaration(p).profile;
    if (profile === "standard" || profile === "full") {
      const own = section(lines, "owner items").filter((l) => !/OWNER-QUEUE\.md/.test(l.text));
      if (own.length)
        p.add("STATE.md", own[0].line, "ST4", "FAIL", `owner items above Minimal live in docs/OWNER-QUEUE.md; STATE.md keeps only a pointer (found ${own.length} other line(s))`);
    }
  }
  audit(p, g?.headDate() ?? new Date().toISOString().slice(0, 10));
  if (p.exists("docs/OWNER-QUEUE.md"))
    queue(p);
  if (g && p.exists("docs/inbox.md") && /^CLOSE/.test(g.headMessage() ?? "")) {
    const l = p.read("docs/inbox.md").split(`
`).findIndex((x) => /^\s*([-*+]|\d+[.)])\s/.test(x));
    if (l >= 0)
      p.add("docs/inbox.md", l + 1, "ST6", "FAIL", "inbox must be empty on a CLOSE commit; drain it into a slice, lesson, decision, owner item or archive line");
  }
}
var AUDIT = /(?<![\w-])audit:\s*last\s+(\d{4}-\d\d-\d\d)\s*\u00B7\s*next\s+(\d{4}-\d\d-\d\d)(?![\w-])/i;
function audit(p, auditAsOf) {
  const profile = readDeclaration(p).profile;
  const file = profile === "minimal" || !profile && !p.exists("docs/README.md") ? "AGENTS.md" : "docs/README.md";
  const lines = p.read(file).split(`
`).slice(0, file === "AGENTS.md" ? 12 : undefined);
  const at = lines.findIndex((l) => /(?<![\w-])audit:\s*last\b/i.test(l));
  const how = "`audit: last YYYY-MM-DD \xB7 next YYYY-MM-DD`";
  if (at < 0) {
    if (profile === "standard" || profile === "full")
      p.add(file, 1, "ST7", "WARN", `no harness-audit line ${how}; the harness audit has no due date`);
    return;
  }
  const m = lines[at].match(AUDIT);
  if (!m) {
    p.add(file, at + 1, "ST7", "WARN", `harness-audit line does not parse; write ${how}`);
    return;
  }
  const late = days2(m[2], auditAsOf);
  if (late > 30)
    p.add(file, at + 1, "ST7", "FAIL", `harness audit was due ${m[2]}, ${late} days before ${auditAsOf} (limit 30); run audit-instructions, audit-skills and audit-memory, then set the next date`);
  else if (late > 0)
    p.add(file, at + 1, "ST7", "WARN", `harness audit was due ${m[2]}, ${late} days before ${auditAsOf}; it fails after 30 days`);
}
function section(lines, name) {
  const out = [];
  let on = false, comment = false;
  lines.forEach((l, i) => {
    if (/^## /.test(l)) {
      on = l.slice(3).trim().toLowerCase().startsWith(name);
      return;
    }
    if (!on)
      return;
    if (comment) {
      comment = !l.includes("-->");
      return;
    }
    if (/^\s*<!--/.test(l)) {
      comment = !l.includes("-->");
      return;
    }
    if (l.trim())
      out.push({ text: l, line: i + 1 });
  });
  return out;
}
function queue(p) {
  const rows = p.read("docs/OWNER-QUEUE.md").split(`
`).map((text, i) => ({ text, line: i + 1 })).filter((r) => r.text.trim().startsWith("|"));
  const cells = (t) => t.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const head2 = rows.find((r) => /decision page/i.test(r.text));
  const col = head2 ? cells(head2.text).findIndex((c) => /^decision page$/i.test(c)) : -1;
  if (!head2 || col < 0) {
    p.add("docs/OWNER-QUEUE.md", 1, "ST5", "FAIL", 'table has no "Decision page" column');
    return;
  }
  for (const r of rows) {
    if (r === head2 || /^\|[\s|:-]+\|?$/.test(r.text.trim()))
      continue;
    if (r.text.includes("~~"))
      p.add("docs/OWNER-QUEUE.md", r.line, "ST5", "FAIL", "struck-through row; a ruled item leaves the queue and becomes a decision record");
    if (!/\]\([^)\s]+\)|https?:\/\/\S/.test(cells(r.text)[col] ?? ""))
      p.add("docs/OWNER-QUEUE.md", r.line, "ST5", "FAIL", "row has no link in the Decision page column");
  }
}

// scripts/lib/disposition.ts
var clean2 = (c) => c.trim().replace(/^`+|`+$/g, "").replace(/^\.\//, "").replace(/#.*$/, "");
var none = (c) => c === "" || /^(-|\u2014|\u2013|n\/a|none)$/i.test(c);
function dispositionRows(text) {
  const lines = text.split(`
`);
  const cells = (l) => l.split("|").slice(1, -1).map((c) => c.trim());
  const hdrAt = (from) => lines.findIndex((l, i) => i >= from && /^\s*\|/.test(l) && ["source", "destination", "action"].every((k) => cells(l).some((c) => c.toLowerCase() === k)));
  const h = lines.findIndex((l) => /^#{1,6}\s.*disposition/i.test(l));
  const at = hdrAt(h < 0 ? 0 : h);
  if (at < 0)
    return null;
  const head2 = cells(lines[at]).map((c) => c.toLowerCase());
  const col = (k) => head2.indexOf(k);
  const rows = [];
  for (let i = at + 2;i < lines.length && /^\s*\|/.test(lines[i]); i++) {
    const c = cells(lines[i]);
    rows.push({ source: clean2(c[col("source")] ?? ""), dest: clean2(c[col("destination")] ?? ""), action: (c[col("action")] ?? "").toLowerCase().replace(/[*`]/g, "").trim(), line: i + 1 });
  }
  return rows;
}
function checkDisposition(p, planRel) {
  const rows = dispositionRows(p.read(planRel));
  if (!rows)
    return false;
  const idxCells = p.read("docs/_archive/index.md").split(`
`).filter((l) => /^\s*\|/.test(l)).map((l) => l.split("|").slice(1, -1).map(clean2));
  const fail = (line, msg) => p.add(planRel, line, "M1", "FAIL", msg);
  const warn = (line, msg) => p.add(planRel, line, "M1", "WARN", msg);
  for (const r of rows) {
    const retire = /^(retire|archive)/.test(r.action);
    const label = r.source || "(no source)";
    if (retire) {
      if (none(r.dest) || !p.present(r.dest))
        fail(r.line, `${label}: ${r.action} row has no archive file at "${r.dest}"`);
      if (!idxCells.some((c) => c.includes(r.source) || r.dest !== "" && c.slice(1).includes(r.dest) && c.some((x) => x === r.source)))
        fail(r.line, `${label}: ${r.action} row has no row in docs/_archive/index.md`);
    } else if (none(r.dest) || !p.present(r.dest))
      fail(r.line, `${label}: destination "${r.dest}" is missing`);
    if (!none(r.dest) && p.dangling(r.dest))
      warn(r.line, `${label}: destination "${r.dest}": symlink target absent`);
    if (/^move/.test(r.action) && r.source && p.present(r.source))
      fail(r.line, `${label}: move row, but the source still exists`);
  }
  return true;
}
function dispositionAll(p) {
  for (const rel of p.walk("docs/slices").filter((f) => /\/plan\.md$/.test(f) && !/\/_/.test(f)))
    checkDisposition(p, rel);
}

// scripts/lib/agents.ts
var SHARED_ROLES = ["bookkeeper", "builder", "challenger", "debugger", "designer", "planner", "qa", "reviewer", "search"];
var SHARED_SKILLS = [
  "audit-instructions",
  "audit-memory",
  "audit-skills",
  "bookkeeping",
  "build-wave",
  "cold-start",
  "council",
  "deliver",
  "design-process",
  "fix-pass",
  "gates",
  "improve",
  "new-project",
  "review"
];
function sharedName(local, kind, specialists = new Set) {
  const n = local.toLowerCase();
  const i = n.indexOf("-");
  const shared = new Set(kind === "agent" ? SHARED_ROLES : SHARED_SKILLS);
  if (kind === "agent" && specialists.has(n) && !shared.has(n))
    return null;
  if (shared.has(n))
    return n;
  return i > 0 && shared.has(n.slice(i + 1)) ? n.slice(i + 1) : null;
}
function bodyLines(text) {
  const m = text.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
  const body = m ? text.slice(m[0].length) : text;
  if (body === "")
    return 0;
  const n = body.split(`
`).length;
  return body.endsWith(`
`) ? n - 1 : n;
}
function agentsAndSkills(p) {
  const profile = readDeclaration(p).profile;
  const declared = new Set(entries(p, "local-overrides").map((s) => s.toLowerCase()));
  const specialists = new Set(entries(p, "specialists").map((s) => s.toLowerCase()));
  const strict = profile === "standard" || profile === "full";
  const agents = p.walk(".claude/agents").filter((f) => /^\.claude\/agents\/[^/]+\.md$/.test(f) && !f.endsWith("/README.md"));
  const skills = p.walk(".claude/skills").filter((f) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f));
  const local = [
    ...agents.map((f) => ({ f, name: f.split("/")[2].replace(/\.md$/, ""), kind: "agent" })),
    ...skills.map((f) => ({ f, name: f.split("/")[2], kind: "skill" }))
  ];
  const wf = p.exists("docs/workflow.md") ? p.read("docs/workflow.md").split(`
`) : [];
  const at = wf.findIndex((l) => /^\s*(?:[-*]\s+)?specialists:/i.test(l)) + 1;
  for (const n of specialists)
    if (SHARED_ROLES.includes(n))
      p.add("docs/workflow.md", at, "A1", strict ? "FAIL" : "WARN", `${n} is a shared role and cannot be declared under specialists:; declare a local copy under local-overrides: instead`);
  for (const { f, name, kind } of local) {
    const shared = sharedName(name, kind, specialists);
    const n = p.lines(f);
    if (shared && n > 40 && !declared.has(name.toLowerCase()))
      p.add(f, 41, "A1", strict ? "FAIL" : "WARN", `local ${kind} ${name} overrides the shared ${shared} and has ${n} lines, budget 40; move project rules to the references file docs/workflow.md names, or declare it under local-overrides: in docs/workflow.md`);
    if (!shared && kind === "agent" && n > 80)
      p.add(f, 81, "A2", "WARN", `specialist ${name} has ${n} lines, budget 80; move method detail to a references file it reads`);
    if (kind === "skill") {
      const b = bodyLines(p.read(f));
      if (b > 150)
        p.add(f, 1, "A3", "WARN", `skill body has ${b} lines, budget 150; move detail to references/`);
    }
  }
}

// scripts/lib/denylist.ts
import { readFileSync as readFileSync3 } from "fs";
function readDenyList(file) {
  return readFileSync3(file, "utf8").split(/\r?\n/).map((t, i) => ({ term: t.trim(), line: i + 1 })).filter((x) => x.term && !x.term.startsWith("#"));
}
function denyList(p, list) {
  const terms = list.map((x) => ({ ...x, re: wordRe([x.term]) }));
  if (!terms.length)
    return;
  for (const rel of repoFiles(p, "text").sort()) {
    p.read(rel).split(`
`).forEach((line, i) => {
      const hit = terms.find((x) => x.re.test(line));
      if (hit)
        p.add(rel, i + 1, "H9", "FAIL", `a term from line ${hit.line} of the deny-list file appears here; remove or reword it`);
    });
  }
}

// scripts/mandate-check.ts
if (process.argv.includes("--version")) {
  console.log(EMBEDDED_VERSION ?? readFileSync4(join4(import.meta.dir, "../VERSION"), "utf8").trim());
  process.exit(0);
}
var args = process.argv.slice(2);
var dl = args.indexOf("--deny-list");
var denyFile = dl >= 0 ? resolve(args.splice(dl, 2)[1] ?? "") : null;
var denyTerms = null;
if (denyFile) {
  try {
    if (!statSync3(denyFile).isFile())
      throw new Error;
    denyTerms = readDenyList(denyFile);
  } catch {
    console.error(`mandate-check: --deny-list needs a readable file: ${denyFile}`);
    process.exit(2);
  }
}
var root = resolve(args[0] ?? ".");
if (!existsSync3(root) || !statSync3(root).isDirectory()) {
  console.error(`mandate-check: project root not found or not a directory: ${root}
Usage: bun run scripts/mandate-check.ts [project-root] [--deny-list <file>]`);
  process.exit(2);
}
var p = new Project(root);
structure(p);
budgets(p);
entry(p);
state(p);
onehome(p);
technical(p);
dispositionAll(p);
agentsAndSkills(p);
hygiene(p);
if (denyTerms)
  denyList(p, denyTerms);
var rows = p.findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
console.log("| file | line | rule | spec | level | message |");
console.log("| --- | --- | --- | --- | --- | --- |");
for (const f of rows)
  console.log(`| ${f.file} | ${f.line} | ${f.rule} | HARNESS.md ${RULES[f.rule]} | ${f.level} | ${f.msg} |`);
var fails = rows.filter((f) => f.level === "FAIL").length;
console.log(`
${fails} FAIL, ${rows.length - fails} WARN`);
process.exit(fails ? 1 : 0);
