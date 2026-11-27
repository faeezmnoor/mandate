import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { EMBEDDED_VERSION } from "./version";
import { pinnedRecords, listedPinned, exampleDirs, inExample } from "./declared";
import { Project, PROFILES, LAYERS, STATUSES, parseHeader, readDeclaration } from "./common";
import { visibility } from "./hygiene-repo";

const MINIMAL = ["README.md", "AGENTS.md", "CLAUDE.md", "STATE.md"];
const STANDARD = ["CHANGELOG.md", "docs/README.md", "docs/OWNER-QUEUE.md", "docs/roadmap.md", "docs/workflow.md", "docs/inbox.md",
  "docs/lessons.md", "docs/product/brief.md", "docs/architecture/overview.md", "docs/decisions/", "docs/slices/", "docs/records/", ".claude/"];
const FULL = ["docs/architecture/code-map.md", "docs/runbooks/"];
// UI/DB add requirements by profile: none at Minimal; Standard needs DESIGN.md (UI) or schema.md (DB); Full adds flows.md and docs/design/.
const UI_FILES: Record<string, string[]> = { minimal: [], standard: ["DESIGN.md"], full: ["DESIGN.md", "docs/product/flows.md", "docs/design/"] };
const DB_FILES: Record<string, string[]> = { minimal: [], standard: ["docs/architecture/schema.md"], full: ["docs/architecture/schema.md"] };
// Retired names (HARNESS.md §2, "Retired paths"), in any letter case, at the root or directly under docs/; docs/backlog.md
// by its path. A slice's or a record's gates.md lies deeper and is never one of them.
const RETIRED = ["handover.md", "workflow-state.md", "agent_team.md", "risky_areas.md", "gates.md"];
const RETIRED_MSG = 'retired path (HARNESS.md §2, "Retired paths")';
/** The file names directly in a project folder ("" or "docs/"), as the directory listing spells them. */
const names = (p: Project, dir: string) => p.exists(dir || ".") && statSync(p.path(dir || ".")).isDirectory()
  ? readdirSync(p.path(dir || "."), { withFileTypes: true }).filter((e) => !e.isDirectory()).map((e) => e.name) : [];



function required(profile: string, ui?: string, db?: string): string[] {
  const set = [...MINIMAL, ...(profile === "minimal" ? [] : STANDARD), ...(profile === "full" ? FULL : [])];
  return [...set, ...(ui === "yes" ? UI_FILES[profile] : []), ...(db === "yes" ? DB_FILES[profile] : [])];
}

/** Layer a path must carry, or null when the folder does not fix it. */
function layerFor(rel: string): string | null {
  if (/^docs\/(OWNER-QUEUE|roadmap|inbox)\.md$/.test(rel)) return "state";
  if (/^docs\/slices\/.*\/gates\.md$/.test(rel)) return "records"; // slice files are knowledge while open (§7); the gate ledger is a record
  if (rel === "STATE.md") return "state";
  if (rel === "CHANGELOG.md") return "records";
  return "knowledge";
}

export function structure(p: Project) {
  const dec = readDeclaration(p);
  const known = (t?: string) => !!t && (PROFILES as readonly string[]).includes(t);
  let profile = "minimal"; // with no usable profile the Minimal set is still checked
  if (!dec.profile) p.add(dec.source, 1, "S8", "FAIL", "no profile declared (docs/README.md declaration line, or the AGENTS.md header at Minimal)");
  else if (!known(dec.profile)) p.add(dec.source, 1, "S6", "FAIL", `profile must be one of ${PROFILES.join(", ")} (got "${dec.profile}")`);
  else profile = dec.profile;
  if (dec.docsProfile && dec.agentsProfile && dec.docsProfile !== dec.agentsProfile)
    p.add("docs/README.md", 1, "S7", "FAIL", `profile "${dec.docsProfile}" here but "${dec.agentsProfile}" in the AGENTS.md header`);
  for (const [k, a, b] of [["UI", dec.docsUi, dec.agentsUi], ["DB", dec.docsDb, dec.agentsDb]])
    if (a && b && a !== b) p.add("docs/README.md", 1, "S7", "FAIL", `${k} "${a}" here but "${b}" in the AGENTS.md header`);
  if (dec.docsMalformed && dec.agentsProfile && dec.agentsProfile !== "minimal")
    p.add("docs/README.md", 1, "S6", "FAIL", "declaration line missing or malformed (Harness: mandate X · Profile: Y · UI: yes|no · DB: yes|no)");
  for (const f of required(profile, dec.ui, dec.db)) {
    if (!p.exists(f.replace(/\/$/, ""))) p.add(f, 1, "S1", "FAIL", `required at ${profile} profile${/DESIGN|flows|design\/|schema/.test(f) ? " with this UI/DB declaration" : ""} but missing`);
  }
  // The string register at Standard with UI: warned, never failed, so a project adopted before it was scaffolded stays green.
  if (profile === "standard" && dec.ui === "yes" && !p.exists("docs/design/words.md"))
    p.add("docs/design/words.md", 1, "S1", "WARN", "docs/design/words.md is missing: at Standard with UI: yes it holds every interface string before a component shows it");
  if (profile !== "minimal") for (const [k, v] of [["UI", dec.ui], ["DB", dec.db]])
    if (v !== "yes" && v !== "no") p.add(dec.source, 1, "S1", "WARN", `${k}: yes|no not declared`);
  // LICENSE by the declared Visibility (docs/README.md's declaration line): none asked of a private repository.
  const vis = visibility(p);
  if (!p.exists("LICENSE") && vis !== "private") p.add("LICENSE", 1, "S1", "WARN", vis === "public"
    ? "LICENSE missing: docs/README.md declares Visibility: public, and a public repository needs a licence or a deliberate all-rights-reserved notice"
    : "LICENSE missing (required if the repository is public; docs/README.md declares no Visibility)");

  for (const dir of ["", "docs/"]) for (const name of names(p, dir)) if (RETIRED.includes(name.toLowerCase()) && p.seen(dir + name))
    p.add(dir + name, 1, "S2", "FAIL", RETIRED_MSG);
  if (p.seen("docs/backlog.md")) p.add("docs/backlog.md", 1, "S2", "FAIL", RETIRED_MSG);

  const ver = dec.version?.match(/^(\d+)\.(\d+)\.\d+$/);
  // Bundled: the embedded version is the plugin version unless a VERSION file is pointed at; from source the repo VERSION file is read.
  const vfile = process.env.MANDATE_VERSION_FILE ?? (EMBEDDED_VERSION ? "" : join(import.meta.dir, "../../VERSION"));
  const plugin = EMBEDDED_VERSION && !process.env.MANDATE_VERSION_FILE ? EMBEDDED_VERSION.match(/^(\d+)\.(\d+)\./)
    : existsSync(vfile) ? readFileSync(vfile, "utf8").trim().match(/^(\d+)\.(\d+)\./) : null;
  if (!ver) p.add(dec.source, 1, "S5", "FAIL", `Mandate version missing or not x.y.z (got "${dec.version ?? ""}")`);
  else if (!plugin) p.add(dec.source, 1, "S5", "FAIL", "plugin VERSION file missing or unreadable; cannot compare");
  else if (ver[1] !== plugin[1] || Math.abs(+ver[2] - +plugin[2]) > 1)
    p.add(dec.source, 1, "S5", "FAIL", `Mandate ${dec.version} is more than one minor from the plugin (${plugin[1]}.${plugin[2]})`);

  // S9: a vendored bundle states its version in a leading `// mandate-check-version: x.y.z` comment (written by the bundle build);
  // the rules page and the gate script vendored beside it carry the same version (vendoredBeside, below).
  if (p.exists(".mandate/mandate-check.mjs")) {
    const head = p.read(".mandate/mandate-check.mjs").split("\n").slice(0, 5).join("\n");
    const bv = head.match(/^\/\/ mandate-check-version:\s*(\d+)\.(\d+)\.\d+\s*$/m);
    if (!bv) p.add(".mandate/mandate-check.mjs", 1, "S9", "FAIL", "vendored bundle has no `// mandate-check-version: x.y.z` comment in its first lines");
    else if (!ver) p.add(".mandate/mandate-check.mjs", 1, "S9", "FAIL", "cannot compare the vendored bundle: declared Mandate version missing or not x.y.z");
    else if (bv[1] !== ver[1] || Math.abs(+bv[2] - +ver[2]) > 1)
      p.add(".mandate/mandate-check.mjs", 1, "S9", "FAIL", `vendored bundle ${bv[0].match(/\d+\.\d+\.\d+/)![0]} is more than one minor from the declared Mandate version ${dec.version}; recopy dist/mandate-check.mjs`);
    vendoredBeside(p, bv?.[0].match(/\d+\.\d+\.\d+/)![0]);
  }

  const hdrFiles = ["AGENTS.md", "STATE.md", "DESIGN.md", "CLAUDE.md", "CHANGELOG.md"].filter((f) => p.seen(f));
  const pinned = pinnedRecords(p), examples = exampleDirs(p);
  for (const rel of [...hdrFiles, ...p.walk("docs").filter((f) => f.endsWith(".md"))]) {
    if (/^docs\/records\//.test(rel)) { recordLayer(p, rel); continue; } // records: H3 checks their header, S4 warns on a layer that is not records
    if (/^docs\/_archive\//.test(rel) || /\/_/.test(rel) || inExample(examples, rel)) continue; // archive: H3 checks its header; templates: location only; declared examples: their own root
    const h = parseHeader(p.read(rel));
    const isRoot = !rel.includes("/");
    if (!h) { if (!isRoot || rel === "AGENTS.md" || rel === "STATE.md") p.add(rel, 1, "S3", "FAIL", "no header comment"); continue; }
    const f = h.fields;
    if (rel === "STATE.md" && !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? "") && !/^verified:\s*\d{4}-\d\d-\d\d/m.test(p.read(rel)))
      p.add(rel, h.line, "S3", "FAIL", "STATE.md needs a `verified: YYYY-MM-DD` line");
    if (rel === "AGENTS.md") {
      if (!f.mandate || !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? "")) p.add(rel, h.line, "S3", "FAIL", "header needs mandate and verified (YYYY-MM-DD); profile is checked by S6/S8");
      continue;
    }
    const layer = f.layer?.split(/\s/)[0], status = f.status?.split(/\s/)[0];
    if (!LAYERS.includes(layer) || !STATUSES.includes(status)) p.add(rel, h.line, "S3", "FAIL", `layer/status invalid (layer=${f.layer}, status=${f.status})`);
    else if (layer !== "records" && rel.startsWith("docs/") && !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? ""))
      p.add(rel, h.line, "S3", "FAIL", "verified date missing or not YYYY-MM-DD");
    const want = layerFor(rel);
    // A pinned record (docs/workflow.md `pinned-records:`) may carry layer records outside docs/records/ when docs/README.md lists it under "Frozen and pinned".
    const pinnedOk = layer === "records" && pinned.some((re) => re.test(rel)) && listedPinned(p, rel);
    if (want && layer && layer !== want && !pinnedOk) p.add(rel, h.line, "S4", "FAIL", `layer "${layer}" does not match its place (expected ${want})`);
  }
}

/** S4 in docs/records/ (a WARN): the CLOSE step sets each moved file's header to `layer: records · status: record`. */
function recordLayer(p: Project, rel: string) {
  const h = parseHeader(p.read(rel)), layer = h?.fields.layer?.split(/\s/)[0];
  if (h && layer && layer !== "records")
    p.add(rel, h.line, "S4", "WARN", `layer "${layer}" in a record (expected records); set the header to layer: records · status: record`);
}

/** S9, beside a vendored bundle: the rules page and the gate script are present and carry the bundle's own version
 *  (all four files of `.mandate/` are copied together from one dist/), and AGENTS.md points to the rules page (WARN). */
function vendoredBeside(p: Project, bundle: string | undefined) {
  const copies: [string, RegExp][] = [[".mandate/RULES.md", /^<!-- mandate-rules-version:\s*(\d+\.\d+\.\d+)\s*-->\s*$/m],
    [".mandate/gate-check.mjs", /^\/\/ gate-check-version:\s*(\d+\.\d+\.\d+)\s*$/m]];
  for (const [f, re] of copies) {
    if (!p.exists(f)) { p.add(f, 1, "S9", "FAIL", `${f} missing beside the vendored bundle; copy the four files of dist/ into .mandate/ together`); continue; }
    const v = p.read(f).split("\n").slice(0, 5).join("\n").match(re)?.[1];
    if (!v) p.add(f, 1, "S9", "FAIL", `${f} has no version line in its first lines`);
    else if (bundle && v !== bundle) p.add(f, 1, "S9", "FAIL", `${f} is ${v} but the vendored bundle is ${bundle}; copy the four files of dist/ into .mandate/ together`);
  }
  if (p.exists("AGENTS.md") && !p.read("AGENTS.md").includes(".mandate/RULES.md"))
    p.add("AGENTS.md", 1, "S9", "WARN", "AGENTS.md does not point to .mandate/RULES.md, Mandate's rules in one page (section 7)");
}
