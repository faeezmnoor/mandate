// scaffold <target-dir> --profile minimal|standard|full --name <project> --ui yes|no --db yes|no --visibility public|private [--stack "<line>"] [--slice <slug>]
// Copies the canonical files for the profile from templates/, fills the placeholders, writes .claude/settings.json with the
// project's default branch (HARNESS.md §10, "A project's settings"), vendors the four files of dist/ (the lint, gate-check,
// the rules page and VERSION) into .mandate/, adds the CI job, writes slice 001's brief unfilled at INTAKE, runs the lint (HARNESS.md §2, §3, §4).
// Never overwrites with a template: a file that exists is printed as "kept" (for a kept settings file, with each template
// rule it lacks); the CI job appended to an existing ci.yml, and a file its generators replace (docs/README.md's generated
// blocks, the code map at Full, the schema page with a database), are printed as "updated";
// a symbolic link below the target on the way to a file it or a generator would write, or a file with a second hard link,
// is "refused", and nothing is written through it; the vendored lint is not run through a linked .mandate.
// Exit 1 when the lint reports FAIL on a target that was empty before the run (a template defect); exit 2 on bad arguments.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { regular } from "./lib/common";
import { hardLinked, linkOnPath, refusal, writeNew, writeOver } from "./lib/gen-common";
import { SETTINGS, defaultBranch, lacking, templateText, withBranch } from "./lib/settings";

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

let created = 0, kept = 0, updated = 0;
// Empty before the run (a `.git` folder aside): only then is a lint FAIL the templates' own (a template defect).
const empty = !existsSync(target) || readdirSync(target).every((e) => e === ".git");
const note = (verb: string, rel: string) => console.log(`${verb.padEnd(8)} ${rel}`);
// The files a generator may write, and their text before this run (null: missing; undefined: a link on the way, which
// put and the generator refuse, or not a regular file, which is never read: put reports it kept). Each is reported once,
// after its generator: created, updated or kept.
const before = new Map<string, string | null | undefined>();
for (const rel of ["docs/README.md", "docs/architecture/code-map.md", "docs/architecture/schema.md"])
  before.set(rel, linkOnPath(target, rel) || (existsSync(join(target, rel)) && !regular(join(target, rel))) ? undefined
    : existsSync(join(target, rel)) ? readFileSync(join(target, rel), "utf8") : null);
/** Report a generated file by what its generator did to it; `fallback` runs when nothing is there to report. */
function generated(rel: string, fallback?: () => void) {
  const was = before.get(rel), file = join(target, rel);
  if (was === undefined || linkOnPath(target, rel) || !regular(file)) return fallback?.();
  if (was === null) { if (fallback) { created++; note("created", rel); } return; } // without a fallback, put created it
  if (readFileSync(file, "utf8") === was) { kept++; return note("kept", rel); }
  updated++; note("updated", `${rel} (rewritten by its generator)`);
}

/** The placeholders every template shares; anything else in angle brackets is for the session to fill. */
/** `keepDates`: leave every `YYYY-MM-DD` for the session to fill (a template the project copies later, whose date is its own). */
function fill(text: string, o: { keepDates?: boolean } = {}): string {
  let t = text
    .replaceAll("<project name>", name!).replaceAll("<Project name>", name!).replaceAll("<project>", name!).replaceAll("<Project>", name!)
    .replaceAll("<minimal|standard|full>", profile!)
    .replaceAll("mandate: <version>", `mandate: ${version}`).replaceAll("mandate `<version>`", `mandate ${version}`).replaceAll("mandate <version>", `mandate ${version}`)
    .replaceAll("profile: minimal|standard|full", `profile: ${profile}`)
    .replaceAll("ui: yes|no", `ui: ${ui}`).replaceAll("db: yes|no", `db: ${db}`)
    .replaceAll("UI: <yes|no>", `UI: ${ui}`).replaceAll("DB: <yes|no>", `DB: ${db}`)
    .replaceAll("Visibility: <public|private>", `Visibility: ${visibility}`)
    .replaceAll("next YYYY-MM-DD", `next ${auditDue}`);
  if (!o.keepDates) t = t.replaceAll("YYYY-MM-DD", date);
  if (stack) t = t.replaceAll("<e.g. Bun 1.x, TypeScript ESM>", stack);
  return t;
}

/** Decision 0001 when the owner gave the stack at kickoff: accepted and ruled by the owner, with no placeholder left. */
const stackRecord = (s: string) => `---\nstatus: accepted\ndate: ${date}\ndecision-makers: the owner (ruled by owner)\n---
<!-- layer: knowledge · status: frozen · verified: ${date} · budget: 80 lines -->\n# Build \`${name}\` on \`${s}\`\n
## Context and problem statement\nThe project needs its runtime and language before the first piece of work. The owner gave them when the project was set up (the new-project skill, step 1).\n
## Considered options\n- A. \`${s}\`, the owner's answer at kickoff.\n
## Decision outcome\nChosen: A, ruled by the owner on ${date}. AGENTS.md section 2 names the commands that go with it.\n
## Consequences\n- Good: every agent reads one stack, from this record and AGENTS.md section 2.\n- Bad: changing it takes a new decision record that supersedes this one.\n`;

/** Write a new file; a symbolic link on the way (checked below the target), or one made after the check, is refused. */
function put(rel: string, content: string | Buffer) {
  const dest = join(target, rel);
  const onPath = linkOnPath(target, rel);
  if (onPath) { kept++; return note("refused", refusal(rel, onPath)); }
  if (existsSync(dest)) { if (before.get(rel) != null) return; kept++; return note("kept", rel); } // a generated file: reported after its generator
  mkdirSync(dirname(dest), { recursive: true });
  try { writeNew(dest, content); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    kept++; return note("refused", refusal(rel, rel)); // a link made at the last segment after the check
  }
  created++; note("created", rel);
}
/** Copy one template file (path relative to templates/) to `to` (default: same path), filling placeholders. */
function tpl(from: string, to = from, edit: (s: string) => string = (s) => s, o: { keepDates?: boolean } = {}) {
  put(to, edit(fill(readFileSync(join(TEMPLATES, from), "utf8"), o)));
}
function tplDir(from: string, skip: (rel: string) => boolean = () => false) {
  for (const e of readdirSync(join(TEMPLATES, from), { withFileTypes: true })) {
    const rel = join(from, e.name);
    if (skip(rel)) continue;
    if (e.isDirectory()) tplDir(rel, skip); else tpl(rel);
  }
}

// The four files vendored into .mandate/, checked before anything is written.
const VENDORED = ["mandate-check.mjs", "gate-check.mjs", "RULES.md", "VERSION"];
for (const f of VENDORED) {
  const src = join(PLUGIN, "dist", f);
  if (!existsSync(src)) { console.error(`dist/${f} not found next to the scaffold (${src})`); process.exit(2); }
}

mkdirSync(target, { recursive: true });

// 1. Minimal set (HARNESS.md §3). LICENSE is the owner's choice: reported, never written.
// At Minimal, AGENTS.md and CLAUDE.md name no file the profile lacks, and AGENTS.md's header carries the audit line (rule
// ST7 reads it there); at Standard and Full the audit line is in docs/README.md and the owner-items cell names the queue.
const AUDIT_FIELD = / · audit: last \S+ · next \S+(?= -->)/;
const minimalAgents = (s: string) => s
  .replace(/^2\. docs\/README\.md — where every fact lives\n/m, "")
  .replace(/^3\. The current slice's .*$/m, "2. The open pull request's description: the intake items, gates and decisions of the current work")
  .replace(/^- Current state: STATE\.md · Owner items: .*\n- Decisions: .*\n- Records \(not reading\): docs\/records\/$/m, "- Current state and owner items: STATE.md")
  .replace(/^- Profile: minimal\. Workflow declaration: docs\/workflow\.md\.$/m, '- Profile: minimal. How work runs: the deliver skill, "At the Minimal profile" (without the plugin, `.mandate/RULES.md` section 2).');
const standardAgents = (s: string) => s.replace(AUDIT_FIELD, "").replace("<STATE.md §Owner items | docs/OWNER-QUEUE.md>", "docs/OWNER-QUEUE.md");
const minimalClaude = (s: string) => s.replace(/^- Status: read STATE\.md and docs\/OWNER-QUEUE\.md and live-verify; no status-report skill\.$/m, "- Status: read STATE.md and live-verify; no status-report skill.");
tpl("README.md"); tpl("AGENTS.md", "AGENTS.md", std ? standardAgents : minimalAgents); tpl("CLAUDE.md", "CLAUDE.md", std ? undefined : minimalClaude);
tpl("STATE.md", "STATE.md", (s) => s.replace(/^verified: .*$/m, `verified: ${date} at 0000000 by scaffold, nothing committed yet; rewrite this line after the first commit`)
  .replace(/^<Minimal profile: the items only the owner can do.*$/m, std ? "- none open in docs/OWNER-QUEUE.md" : "- none"));

// The permission rules (docs/permissions.md), at every profile, with the default branch filled; an existing file is kept
// byte for byte and the scaffold prints each template rule it lacks; a symbolic link on the way is never written
// through.
const branch = defaultBranch(target);
const settings = withBranch(templateText(PLUGIN), branch.name);
console.log(`settings: default branch ${branch.name} (${branch.from})`);
const link = [".claude", SETTINGS].find((rel) => { try { return lstatSync(join(target, rel)).isSymbolicLink(); } catch { return false; } });
if (link) {
  kept++; note("refused", `${link} is a symbolic link; the scaffold never writes a settings file through one: replace it with a folder or file and add the rules of the plugin's templates/${SETTINGS} by hand`);
} else if (existsSync(join(target, SETTINGS))) {
  kept++; note("kept", SETTINGS);
  const miss = lacking(readFileSync(join(target, SETTINGS), "utf8"), settings);
  if (miss === null) console.log(`         ${SETTINGS} is not JSON: add the rules of the plugin's templates/${SETTINGS} by hand`);
  else for (const l of miss) console.log(`         ${l}`);
} else {
  put(SETTINGS, settings);
}

if (std) {
  // 2. Standard additions.
  tpl("docs/README.md"); tpl("docs/OWNER-QUEUE.md", "docs/OWNER-QUEUE.md", (s) => s.replace(/^\| OQ-01 .*\n?/m, "")); tpl("docs/roadmap.md"); tpl("docs/workflow.md"); tpl("docs/inbox.md");
  tpl("docs/lessons.md"); tpl("docs/product/brief.md"); tpl("docs/architecture/overview.md"); tpl("docs/_archive/index.md");
  tpl("docs/decisions/_template.md", undefined, undefined, { keepDates: true }); tpl("docs/decisions/_brief.md", undefined, undefined, { keepDates: true });
  // Decision 0001: the owner's stack answer (--stack) is a ruling, so the record is accepted; without one it waits on it.
  if (stack) put("docs/decisions/0001-stack.md", stackRecord(stack));
  else put("docs/decisions/0001-stack.md", fill(readFileSync(join(TEMPLATES, "docs/decisions/_template.md"), "utf8"))
    .replace("status: proposed | accepted | rejected | deprecated | superseded", "status: proposed")
    .replace(/^date: .*$/m, (l) => `${l}\nwaits-on: the owner's stack answer (new-project step 1)`)
    .replace(/^<!-- layer: knowledge · status: frozen once accepted.*-->$/m, `<!-- layer: knowledge · status: living (proposed until accepted) · verified: ${date} · budget: 80 lines -->`)
    .replace(/^(consulted|supersedes|superseded-by): <optional.*\n/gm, "")
    .replace(/^decision-makers: .*$/m, "decision-makers: the orchestrator")
    .replace(/^# .*$/m, "# Stack and runtime"));
  tpl("docs/records/.gitkeep"); tpl("docs/records/measurements.csv"); tpl("docs/records/improve/_template.md"); tpl("docs/slices/.gitkeep"); tpl(".claude/rules/README.md");
  put("CHANGELOG.md", `<!-- layer: records · status: record · verified: ${date} -->\n# Changelog — ${name}\n\n## ${date}\n- Adopted Mandate ${version} at ${profile} profile (scaffold).\n`);
  for (const f of readdirSync(join(TEMPLATES, "docs/slices/_template"))) tpl(join("docs/slices/_template", f));
  tpl("docs/slices/_template/brief.md", `docs/slices/001-${sliceSlug}/brief.md`, (s) =>
    s.replaceAll("<id>", "001").replaceAll("<slug>", sliceSlug).replace(/^Status: INTAKE$/m, "Status: INTAKE. Written by the scaffold: the first piece of work fills the Intake section and its Goal line, and no agent is dispatched on this brief until then."));
  if (ui === "yes") tpl("DESIGN.md");
  if (ui === "yes" && !full) tpl("docs/design/words.md"); // Full copies the whole of docs/design/ below
}
if (full) {
  tpl("docs/runbooks/_template.md");
  if (ui === "yes") { tpl("docs/product/flows.md"); tplDir("docs/design"); }
}

// 3. Vendored lint, gate script and rules page, all of the plugin's own version: ".mandate/mandate-check.mjs",
// ".mandate/gate-check.mjs", ".mandate/RULES.md" and ".mandate/VERSION".
for (const f of VENDORED) put(`.mandate/${f}`, readFileSync(join(PLUGIN, "dist", f)));

// 4. CI: the template as ci.yml; the job block appended to an existing ci.yml; a lone workflow when other workflows exist.
const ciTpl = readFileSync(join(TEMPLATES, ".github-ci-minimal.yml"), "utf8");
const job = ciTpl.slice(ciTpl.indexOf("  mandate-check:"), ciTpl.indexOf("  # A lint the repo"));
const wf = join(target, ".github/workflows");
const CI = ".github/workflows/ci.yml", ciPath = join(target, CI);
const others = existsSync(wf) ? readdirSync(wf).filter((f) => /\.ya?ml$/.test(f)) : [];
// A workflow reached through a symbolic link, dangling or live, is not read: refused here, ci.yml by the update below.
const wfLink = (f: string) => linkOnPath(target, `.github/workflows/${f}`);
for (const f of others) { const l = f === "ci.yml" ? null : wfLink(f); if (l) { kept++; note("refused", refusal(`.github/workflows/${f}`, l)); } }
const ciLink = linkOnPath(target, CI);
if (others.some((f) => !wfLink(f) && /mandate-check/.test(readFileSync(join(wf, f), "utf8")))) { kept++; note("kept", ".github/workflows (mandate-check job present)"); }
else if (ciLink) { kept++; note("refused", refusal(CI, ciLink)); }
else if (existsSync(ciPath)) {
  const cur = readFileSync(ciPath, "utf8");
  const tops = cur.split("\n").filter((l) => /^[A-Za-z_-]+:/.test(l));
  if (tops[tops.length - 1]?.startsWith("jobs:")) {
    try { writeOver(ciPath, cur.replace(/\n*$/, "\n") + job); updated++; note("updated", ".github/workflows/ci.yml (mandate-check job appended)"); }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== "EMLINK") throw e; kept++; note("refused", hardLinked(CI)); }
  } else { kept++; note("kept", ".github/workflows/ci.yml; add this job by hand under jobs: (not the last key)\n" + job); }
} else if (others.length) {
  put(".github/workflows/mandate-check.yml", `name: mandate-check\non:\n  pull_request:\n  push:\n    branches: [main]\njobs:\n${job}`);
} else put(".github/workflows/ci.yml", ciTpl);

// 5. Generated documents and blocks, from this plugin's own generators.
// A generator's refusal (a symbolic link on the way to the file it writes) is always relayed, and counts as kept.
const gen = (script: string, quiet = false) => {
  const r = Bun.spawnSync(["bun", join(HERE, script), target], { env: { ...process.env, MANDATE_PLUGIN: PLUGIN } });
  const err = r.stderr.toString().trim(), refused = /: refused `/.test(err);
  if (refused) kept++;
  if (r.exitCode !== 0 && (!quiet || refused)) console.error(`${script}: exit ${r.exitCode} ${err}`);
};
if (std) for (const g of ["gen-decision-index.ts", "gen-roster.ts"]) gen(g);
if (full) gen("gen-code-map.ts", true); // exits 1 on a tree with no code: the placeholder below stands in
if (std && db === "yes") gen("gen-schema.ts", true); // exits 2 until a schema source exists

// A generated document with nothing to read yet still needs its header (K4) so the lint can follow it once a generator has a source.
const placeholder = (rel: string, what: string, gen: string) => put(rel, `<!-- layer: knowledge · status: living · generated: ${what} @ 0000000 · verified: ${date} -->\n# ${rel.endsWith("schema.md") ? "Schema" : "Code map"} — ${name}\n\nNothing to read yet. After the first ${what}, run \`bun scripts/${gen} .\` from the Mandate plugin and commit the result.\n`);
if (std) generated("docs/README.md");
if (std && db === "yes") generated("docs/architecture/schema.md", () => placeholder("docs/architecture/schema.md", "migration", "gen-schema.ts"));
if (full) generated("docs/architecture/code-map.md", () => placeholder("docs/architecture/code-map.md", "code", "gen-code-map.ts"));

console.log(`\n${created} created, ${kept} kept${updated ? `, ${updated} updated` : ""}. LICENSE: not written; the owner chooses (a public repository needs one).`);

// 6. The lint, last; never run through a symbolic link (it would run whatever script lies at the other end).
const lintLink = linkOnPath(target, ".mandate/mandate-check.mjs");
if (lintLink) note("refused", `the lint: \`${lintLink}\` is a symbolic link, so \`.mandate/mandate-check.mjs\` was not run; replace the link with a folder and run again`);
else {
  const lint = Bun.spawnSync(["bun", join(target, ".mandate/mandate-check.mjs"), target], { cwd: target });
  const out = lint.stdout.toString() + lint.stderr.toString();
  console.log(out.trimEnd());
  const fails = Number(out.match(/(\d+) FAIL/)?.[1] ?? 0);
  if (fails > 0 && empty) { console.error("\nscaffold: the lint FAILs on a freshly scaffolded empty target; that is a template defect."); process.exit(1); }
}
