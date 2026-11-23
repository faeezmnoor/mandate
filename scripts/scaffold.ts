// scaffold <target-dir> --profile minimal|standard|full --name <project> --ui yes|no --db yes|no --visibility public|private [--stack "<line>"] [--slice <slug>]
// Copies the canonical files for the profile from templates/, fills the placeholders, vendors the lint into .mandate/, adds the CI job, opens slice 001 in PLANNING, runs the lint (HARNESS.md §2, §3, §4).
// Never overwrites: a file that exists is printed as "kept". Exit 1 when the lint reports FAIL on a target that kept nothing (a template defect); exit 2 on bad arguments.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const HERE = import.meta.dir;
const PLUGIN = resolve(HERE, "..");
const TEMPLATES = join(PLUGIN, "templates");

function usage(msg: string): never {
  console.error(`${msg}\nusage: bun scripts/scaffold.ts <target-dir> --profile minimal|standard|full --name <project> --ui yes|no --db yes|no --visibility public|private [--stack "<one line>"] [--slice <slug>]`);
  process.exit(2);
}

const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const pos = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
if (!pos[0]) usage("target directory missing");
const target = resolve(pos[0]);
const profile = opt("profile"), name = opt("name"), ui = opt("ui"), db = opt("db"), visibility = opt("visibility");
const stack = opt("stack"), sliceSlug = opt("slice") ?? "first-slice";
if (!profile || !["minimal", "standard", "full"].includes(profile)) usage("--profile must be minimal, standard or full");
if (!name?.trim()) usage("--name is required");
if (ui !== "yes" && ui !== "no") usage("--ui must be yes or no");
if (db !== "yes" && db !== "no") usage("--db must be yes or no");
if (visibility !== "public" && visibility !== "private") usage("--visibility must be public or private");
if (!/^[a-z0-9][a-z0-9-]*$/.test(sliceSlug)) usage("--slice must be lower-case words joined by hyphens");
if (existsSync(target) && !statSync(target).isDirectory()) usage(`not a directory: ${target}`);

const version = readFileSync(join(PLUGIN, "VERSION"), "utf8").trim();
const date = process.env.MANDATE_GEN_DATE ?? new Date().toISOString().slice(0, 10);
const due = new Date(`${date}T00:00:00Z`); due.setUTCMonth(due.getUTCMonth() + 6);
const auditDue = due.toISOString().slice(0, 10); // the first harness audit is due six months on (lint ST7)
const rank = { minimal: 0, standard: 1, full: 2 }[profile]!;
const std = rank >= 1, full = rank >= 2;

let created = 0, kept = 0;
const note = (verb: string, rel: string) => console.log(`${verb.padEnd(8)} ${rel}`);

/** The placeholders every template shares; anything else in angle brackets is for the session to fill. */
function fill(text: string): string {
  let t = text
    .replaceAll("<project name>", name!).replaceAll("<Project name>", name!).replaceAll("<project>", name!).replaceAll("<Project>", name!)
    .replaceAll("<minimal|standard|full>", profile!)
    .replaceAll("mandate: <version>", `mandate: ${version}`).replaceAll("mandate `<version>`", `mandate ${version}`).replaceAll("mandate <version>", `mandate ${version}`)
    .replaceAll("profile: minimal|standard|full", `profile: ${profile}`)
    .replaceAll("ui: yes|no", `ui: ${ui}`).replaceAll("db: yes|no", `db: ${db}`)
    .replaceAll("UI: <yes|no>", `UI: ${ui}`).replaceAll("DB: <yes|no>", `DB: ${db}`)
    .replaceAll("Visibility: <public|private>", `Visibility: ${visibility}`)
    .replaceAll("next YYYY-MM-DD", `next ${auditDue}`).replaceAll("YYYY-MM-DD", date);
  if (stack) t = t.replaceAll("<e.g. Bun 1.x, TypeScript ESM>", stack);
  return t;
}

function put(rel: string, content: string | Buffer, mode?: number) {
  const dest = join(target, rel);
  if (existsSync(dest)) { kept++; return note("kept", rel); }
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
  if (mode) chmodSync(dest, mode);
  created++; note("created", rel);
}
/** Copy one template file (path relative to templates/) to `to` (default: same path), filling placeholders. */
function tpl(from: string, to = from, edit: (s: string) => string = (s) => s) {
  put(to, edit(fill(readFileSync(join(TEMPLATES, from), "utf8"))));
}
function tplDir(from: string, skip: (rel: string) => boolean = () => false) {
  for (const e of readdirSync(join(TEMPLATES, from), { withFileTypes: true })) {
    const rel = join(from, e.name);
    if (skip(rel)) continue;
    if (e.isDirectory()) tplDir(rel, skip); else tpl(rel);
  }
}

mkdirSync(target, { recursive: true });

// 1. Minimal set (HARNESS.md §3). LICENSE is the owner's choice: reported, never written.
tpl("README.md"); tpl("AGENTS.md"); tpl("CLAUDE.md");
tpl("STATE.md", "STATE.md", (s) => s.replace(/^verified: .*$/m, `verified: ${date} at 0000000 by scaffold, nothing committed yet; the new-project skill rewrites this line after the first commit`));

if (std) {
  // 2. Standard additions.
  tpl("docs/README.md"); tpl("docs/OWNER-QUEUE.md", "docs/OWNER-QUEUE.md", (s) => s.replace(/^\| OQ-01 .*\n?/m, "")); tpl("docs/roadmap.md"); tpl("docs/workflow.md"); tpl("docs/inbox.md");
  tpl("docs/lessons.md"); tpl("docs/product/brief.md"); tpl("docs/architecture/overview.md"); tpl("docs/_archive/index.md");
  tpl("docs/decisions/_template.md");
  put("docs/decisions/0001-stack.md", fill(readFileSync(join(TEMPLATES, "docs/decisions/_template.md"), "utf8"))
    .replace("status: proposed | accepted | rejected | deprecated | superseded", "status: proposed")
    .replace(/^<!-- layer: knowledge · status: frozen once accepted.*-->$/m, `<!-- layer: knowledge · status: living (proposed until accepted) · verified: ${date} · budget: 80 lines -->`)
    .replace(/^(consulted|supersedes|superseded-by): <optional.*\n/gm, "")
    .replace(/^decision-makers: .*$/m, "decision-makers: the orchestrator")
    .replace(/^# .*$/m, "# Stack and runtime"));
  tpl("docs/records/.gitkeep"); tpl("docs/records/measurements.csv"); tpl("docs/records/improve/_template.md"); tpl("docs/slices/.gitkeep"); tpl(".claude/rules/README.md");
  put("CHANGELOG.md", `<!-- layer: records · status: record · verified: ${date} -->\n# Changelog — ${name}\n\n## ${date}\n- Adopted Mandate ${version} at ${profile} profile (scaffold).\n`);
  for (const f of readdirSync(join(TEMPLATES, "docs/slices/_template"))) tpl(join("docs/slices/_template", f));
  tpl("docs/slices/_template/brief.md", `docs/slices/001-${sliceSlug}/brief.md`, (s) =>
    s.replaceAll("<id>", "001").replaceAll("<slug>", sliceSlug).replace(/^(# .*)$/m, "$1\nStatus: PLANNING. Goal, scope and rules are not yet written; no builder is dispatched until they are."));
  if (ui === "yes") tpl("DESIGN.md");
}
if (full) {
  tpl("docs/runbooks/_template.md");
  if (ui === "yes") { tpl("docs/product/flows.md"); tplDir("docs/design"); }
}

// 3. Vendored lint, tied to the plugin's own version.
const bundle = join(PLUGIN, "dist/mandate-check.mjs");
if (!existsSync(bundle)) { console.error(`dist/mandate-check.mjs not found next to the scaffold (${bundle})`); process.exit(2); }
put(".mandate/mandate-check.mjs", readFileSync(bundle));
put(".mandate/VERSION", readFileSync(join(PLUGIN, "dist/VERSION")));

// 4. CI: the template as ci.yml; the job block appended to an existing ci.yml; a lone workflow when other workflows exist.
const ciTpl = readFileSync(join(TEMPLATES, ".github-ci-minimal.yml"), "utf8");
const job = ciTpl.slice(ciTpl.indexOf("  mandate-check:"), ciTpl.indexOf("  # A lint the repo"));
const wf = join(target, ".github/workflows");
const ciPath = join(wf, "ci.yml");
const others = existsSync(wf) ? readdirSync(wf).filter((f) => /\.ya?ml$/.test(f)) : [];
if (others.some((f) => /mandate-check/.test(readFileSync(join(wf, f), "utf8")))) { kept++; note("kept", ".github/workflows (mandate-check job present)"); }
else if (existsSync(ciPath)) {
  const cur = readFileSync(ciPath, "utf8");
  const tops = cur.split("\n").filter((l) => /^[A-Za-z_-]+:/.test(l));
  if (tops[tops.length - 1]?.startsWith("jobs:")) {
    writeFileSync(ciPath, cur.replace(/\n*$/, "\n") + job); created++; note("updated", ".github/workflows/ci.yml (mandate-check job appended)");
  } else { kept++; note("kept", ".github/workflows/ci.yml; add this job by hand under jobs: (not the last key)\n" + job); }
} else if (others.length) {
  put(".github/workflows/mandate-check.yml", `name: mandate-check\non:\n  pull_request:\n  push:\n    branches: [main]\njobs:\n${job}`);
} else put(".github/workflows/ci.yml", ciTpl);

// 5. Generated documents and blocks, from this plugin's own generators.
const gen = (script: string) => Bun.spawnSync(["bun", join(HERE, script), target], { env: { ...process.env, MANDATE_PLUGIN: PLUGIN } });
if (std) for (const g of ["gen-decision-index.ts", "gen-roster.ts"]) { const r = gen(g); if (r.exitCode !== 0) console.error(`${g}: exit ${r.exitCode} ${r.stderr.toString().trim()}`); }
if (full) gen("gen-code-map.ts"); // exits 1 on a tree with no code: the placeholder below stands in
if (std && db === "yes") gen("gen-schema.ts"); // exits 2 until a schema source exists

// A generated document with nothing to read yet still needs its header (K4) so the lint can follow it once a generator has a source.
const placeholder = (rel: string, what: string, gen: string) => put(rel, `<!-- layer: knowledge · status: living · generated: ${what} @ 0000000 · verified: ${date} -->\n# ${rel.endsWith("schema.md") ? "Schema" : "Code map"} — ${name}\n\nNothing to read yet. After the first ${what}, run \`bun scripts/${gen} .\` from the Mandate plugin and commit the result.\n`);
if (std && db === "yes") placeholder("docs/architecture/schema.md", "migration", "gen-schema.ts");
if (full) placeholder("docs/architecture/code-map.md", "code", "gen-code-map.ts");

console.log(`\n${created} created, ${kept} kept. LICENSE: not written; the owner chooses (a public repository needs one).`);

// 6. The lint, last.
const lint = Bun.spawnSync(["bun", join(target, ".mandate/mandate-check.mjs"), target], { cwd: target });
const out = lint.stdout.toString() + lint.stderr.toString();
console.log(out.trimEnd());
const fails = Number(out.match(/(\d+) FAIL/)?.[1] ?? 0);
if (fails > 0 && kept === 0) { console.error("\nscaffold: the lint FAILs on a freshly scaffolded empty target; that is a template defect."); process.exit(1); }
