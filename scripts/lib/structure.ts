import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { EMBEDDED_VERSION } from "./version";
import { pinnedRecords, listedPinned, exampleDirs, inExample } from "./declared";
import { Project, TIERS, LAYERS, STATUSES, parseHeader, readDeclaration } from "./common";

const MINIMAL = ["README.md", "AGENTS.md", "CLAUDE.md", "STATE.md"];
const STANDARD = ["CHANGELOG.md", "docs/README.md", "docs/OWNER-QUEUE.md", "docs/roadmap.md", "docs/workflow.md", "docs/inbox.md",
  "docs/lessons.md", "docs/product/brief.md", "docs/architecture/overview.md", "docs/decisions/", "docs/slices/", "docs/records/", ".claude/"];
const FULL = ["docs/architecture/code-map.md", "docs/runbooks/"];
// UI/DB add requirements by tier: none at Minimal; Standard needs DESIGN.md (UI) or schema.md (DB); Full adds flows.md and docs/design/.
const UI_FILES: Record<string, string[]> = { minimal: [], standard: ["DESIGN.md"], full: ["DESIGN.md", "docs/product/flows.md", "docs/design/"] };
const DB_FILES: Record<string, string[]> = { minimal: [], standard: ["docs/architecture/schema.md"], full: ["docs/architecture/schema.md"] };
const RETIRED = ["HANDOVER.md", "workflow-state.md", "AGENT_TEAM.md", "risky_areas.md", "GATES.md", "docs/backlog.md"];



function required(tier: string, ui?: string, db?: string): string[] {
  const set = [...MINIMAL, ...(tier === "minimal" ? [] : STANDARD), ...(tier === "full" ? FULL : [])];
  return [...set, ...(ui === "yes" ? UI_FILES[tier] : []), ...(db === "yes" ? DB_FILES[tier] : [])];
}

/** Layer a path must carry, or null when the folder does not fix it. */
function layerFor(rel: string): string | null {
  if (/^docs\/(OWNER-QUEUE|roadmap|inbox)\.md$/.test(rel)) return "state";
  if (/^docs\/slices\/.*\/gates\.md$/.test(rel)) return "records"; // slice files are knowledge while open (§8); the gate ledger is a record
  if (rel === "STATE.md") return "state";
  if (rel === "CHANGELOG.md") return "records";
  return "knowledge";
}

export function structure(p: Project) {
  const dec = readDeclaration(p);
  const known = (t?: string) => !!t && (TIERS as readonly string[]).includes(t);
  let tier = "minimal"; // with no usable tier the Minimal set is still checked
  if (!dec.tier) p.add(dec.source, 1, "S8", "FAIL", "no tier declared (docs/README.md declaration line, or the AGENTS.md header at Minimal)");
  else if (!known(dec.tier)) p.add(dec.source, 1, "S6", "FAIL", `tier must be one of ${TIERS.join(", ")} (got "${dec.tier}")`);
  else tier = dec.tier;
  if (dec.docsTier && dec.agentsTier && dec.docsTier !== dec.agentsTier)
    p.add("docs/README.md", 1, "S7", "FAIL", `tier "${dec.docsTier}" here but "${dec.agentsTier}" in the AGENTS.md header`);
  for (const [k, a, b] of [["UI", dec.docsUi, dec.agentsUi], ["DB", dec.docsDb, dec.agentsDb]])
    if (a && b && a !== b) p.add("docs/README.md", 1, "S7", "FAIL", `${k} "${a}" here but "${b}" in the AGENTS.md header`);
  if (dec.docsMalformed && dec.agentsTier && dec.agentsTier !== "minimal")
    p.add("docs/README.md", 1, "S6", "FAIL", "declaration line missing or malformed (Standard: mandate X · Tier: Y · UI: yes|no · DB: yes|no)");
  for (const f of required(tier, dec.ui, dec.db)) {
    if (!p.exists(f.replace(/\/$/, ""))) p.add(f, 1, "S1", "FAIL", `required at ${tier} tier${/DESIGN|flows|design\/|schema/.test(f) ? " with this UI/DB declaration" : ""} but missing`);
  }
  if (tier !== "minimal") for (const [k, v] of [["UI", dec.ui], ["DB", dec.db]])
    if (v !== "yes" && v !== "no") p.add(dec.source, 1, "S1", "WARN", `${k}: yes|no not declared`);
  if (!p.exists("LICENSE")) p.add("LICENSE", 1, "S1", "WARN", "LICENSE missing (required if the repo is public; visibility is not machine-readable)");

  for (const r of RETIRED) if (p.seen(r)) p.add(r, 1, "S2", "FAIL", "retired path (STANDARD.md §3 'Not in the map')");

  const ver = dec.version?.match(/^(\d+)\.(\d+)\.\d+$/);
  // Bundled: the embedded version is the plugin version unless a VERSION file is pointed at; from source the repo VERSION file is read.
  const vfile = process.env.STANDARD_VERSION_FILE ?? (EMBEDDED_VERSION ? "" : join(import.meta.dir, "../../VERSION"));
  const plugin = EMBEDDED_VERSION && !process.env.STANDARD_VERSION_FILE ? EMBEDDED_VERSION.match(/^(\d+)\.(\d+)\./)
    : existsSync(vfile) ? readFileSync(vfile, "utf8").trim().match(/^(\d+)\.(\d+)\./) : null;
  if (!ver) p.add(dec.source, 1, "S5", "FAIL", `standard version missing or not x.y.z (got "${dec.version ?? ""}")`);
  else if (!plugin) p.add(dec.source, 1, "S5", "FAIL", "plugin VERSION file missing or unreadable; cannot compare");
  else if (ver[1] !== plugin[1] || Math.abs(+ver[2] - +plugin[2]) > 1)
    p.add(dec.source, 1, "S5", "FAIL", `standard ${dec.version} is more than one minor from the plugin (${plugin[1]}.${plugin[2]})`);

  // S9: a vendored bundle states its version in a leading `// standard-check-version: x.y.z` comment (written by the bundle build).
  if (p.exists(".standard/standard-check.mjs")) {
    const head = p.read(".standard/standard-check.mjs").split("\n").slice(0, 5).join("\n");
    const bv = head.match(/^\/\/ standard-check-version:\s*(\d+)\.(\d+)\.\d+\s*$/m);
    if (!bv) p.add(".standard/standard-check.mjs", 1, "S9", "FAIL", "vendored bundle has no `// standard-check-version: x.y.z` comment in its first lines");
    else if (!ver) p.add(".standard/standard-check.mjs", 1, "S9", "FAIL", "cannot compare the vendored bundle: declared standard version missing or not x.y.z");
    else if (bv[1] !== ver[1] || Math.abs(+bv[2] - +ver[2]) > 1)
      p.add(".standard/standard-check.mjs", 1, "S9", "FAIL", `vendored bundle ${bv[0].match(/\d+\.\d+\.\d+/)![0]} is more than one minor from the declared standard ${dec.version}; recopy dist/standard-check.mjs`);
  }

  const hdrFiles = ["AGENTS.md", "STATE.md", "DESIGN.md", "CLAUDE.md", "CHANGELOG.md"].filter((f) => p.seen(f));
  const pinned = pinnedRecords(p), examples = exampleDirs(p);
  for (const rel of [...hdrFiles, ...p.walk("docs").filter((f) => f.endsWith(".md"))]) {
    if (/^docs\/(records|_archive)\//.test(rel) || /\/_/.test(rel) || inExample(examples, rel)) continue; // records and archive: H3 checks their header; templates: location only; declared examples: their own root
    const h = parseHeader(p.read(rel));
    const isRoot = !rel.includes("/");
    if (!h) { if (!isRoot || rel === "AGENTS.md" || rel === "STATE.md") p.add(rel, 1, "S3", "FAIL", "no header comment"); continue; }
    const f = h.fields;
    if (rel === "STATE.md" && !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? "") && !/^verified:\s*\d{4}-\d\d-\d\d/m.test(p.read(rel)))
      p.add(rel, h.line, "S3", "FAIL", "STATE.md needs a `verified: YYYY-MM-DD` line");
    if (rel === "AGENTS.md") {
      if (!f.standard || !/^\d{4}-\d\d-\d\d$/.test(f.verified ?? "")) p.add(rel, h.line, "S3", "FAIL", "header needs standard and verified (YYYY-MM-DD); tier is checked by S6/S8");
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
