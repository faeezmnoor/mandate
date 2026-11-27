#!/usr/bin/env bun
// fleet-check: one row per repository: declared Mandate version, vendored bundle version, lint result under the
// repository's own bundle and under this plugin's current bundle, STATE.md's verified age in days, the open owner items
// and the last cold-start test, warning past 35 days (HARNESS.md §11; stands in for gen-fleet until FLEET.md is built),
// and the `models-verified:` date of docs/workflow-models.md, warning past 90 days (a model upgrade is a harness-audit
// trigger, HARNESS.md §11). Read-only.
// Usage: bun scripts/fleet-check.ts <file listing one repository path per line> | <repository path>...
// The list file stays outside the repository (it holds home paths). Exit 2 on bad arguments; otherwise 0 (a report).
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { Project, readDeclaration } from "./lib/common";
import { queueRows } from "./lib/state";

const PLUGIN_BUNDLE = join(import.meta.dir, "../dist/mandate-check.mjs");
const args = process.argv.slice(2);
if (!args.length) { console.error("usage: bun scripts/fleet-check.ts <list-file | repository path...>"); process.exit(2); }
const repos = args.length === 1 && existsSync(args[0]) && statSync(args[0]).isFile()
  ? readFileSync(args[0], "utf8").split("\n").map((l) => l.replace(/#.*$/, "").trim()).filter(Boolean)
  : args;
const today = process.env.MANDATE_GEN_DATE ?? new Date().toISOString().slice(0, 10);
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const MODELS = process.env.MANDATE_MODELS_FILE ?? join(import.meta.dir, "../docs/workflow-models.md");

/** The models line: the date and its age, a WARN past 90 days, or a WARN when the line is missing. */
export function modelsLine(text: string, on: string): string {
  const d = text.match(/^models-verified:\s*(\d{4}-\d\d-\d\d)\s*$/m)?.[1];
  if (!d) return "WARN models-verified: no date in docs/workflow-models.md; check each alias and write `models-verified: YYYY-MM-DD`";
  const age = days(d, on);
  return age > 90 ? `WARN models-verified: ${d} (${age} days, limit 90); check each alias, and run the harness audits if one moved`
    : `models-verified: ${d} (${age} days)`;
}

/** "N FAIL, M WARN" from a bundle run, or why there is none. */
export function lint(bundle: string, repo: string): string {
  if (!existsSync(bundle)) return "no bundle";
  const r = Bun.spawnSync(["bun", bundle, repo], { cwd: repo });
  return (r.stdout.toString() + r.stderr.toString()).match(/(\d+) FAIL, (\d+) WARN/)?.[0] ?? `no summary (exit ${r.exitCode})`;
}

const COLD_LIMIT = 35;
/** Open owner items: the rows of the queue when it is a file; at Minimal, STATE.md's Owner items list lines other than
 *  "none"; "—" otherwise (above Minimal STATE.md holds only the pointer line, which is not an item). */
function ownerItems(repo: string, state: string, profile: string | undefined): string {
  const q = join(repo, "docs/OWNER-QUEUE.md");
  if (existsSync(q) && statSync(q).isFile()) return String(queueRows(readFileSync(q, "utf8")));
  const sec = profile === "minimal" ? state.split(/^## Owner items[^\n]*\n/m)[1] : undefined;
  return sec === undefined ? "—" : String(sec.split(/^## /m)[0].split("\n").filter((l) => /^\s*[-*]\s/.test(l) && !/^\s*[-*]\s+none\b/i.test(l)).length);
}
/** STATE.md's "Last cold-start test: YYYY-MM-DD, <result>": its date, result and age, a WARN past COLD_LIMIT days. */
function coldStart(state: string, on: string): string {
  const m = state.match(/Last cold-start test:\s*(\d{4}-\d\d-\d\d),?\s*(\w+)/i);
  if (!m) return "none recorded";
  const age = days(m[1], on);
  return age > COLD_LIMIT ? `WARN ${m[1]} ${m[2]} (${age} days, limit ${COLD_LIMIT})` : `${m[1]} ${m[2]} (${age} days)`;
}

function bundleVersion(repo: string): string {
  const v = join(repo, ".mandate/VERSION");
  if (existsSync(v)) return readFileSync(v, "utf8").trim();
  const b = join(repo, ".mandate/mandate-check.mjs");
  return existsSync(b) ? readFileSync(b, "utf8").match(/mandate-check-version: (\S+)/)?.[1] ?? "unknown" : "none";
}

console.log(modelsLine(existsSync(MODELS) ? readFileSync(MODELS, "utf8") : "", today) + "\n");
console.log(`| repository | declared | bundle | lint (own bundle) | lint (current ${readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim()}) | STATE age (days) | owner items | last cold-start |`);
console.log("| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const raw of repos) {
  const repo = resolve(raw);
  if (!existsSync(repo) || !statSync(repo).isDirectory()) { console.log(`| ${basename(repo)} | missing | — | — | — | — | — | — |`); continue; }
  const dec = readDeclaration(new Project(repo));
  const state = existsSync(join(repo, "STATE.md")) ? readFileSync(join(repo, "STATE.md"), "utf8") : "";
  const verified = state.match(/^verified:\s*(\d{4}-\d{2}-\d{2})/m)?.[1];
  console.log(`| ${basename(repo)} | ${dec.version ?? "none"} | ${bundleVersion(repo)} | ${lint(join(repo, ".mandate/mandate-check.mjs"), repo)} | ${lint(PLUGIN_BUNDLE, repo)} | ${verified ? days(verified, today) : "no verified line"} | ${ownerItems(repo, state, dec.profile)} | ${coldStart(state, today)} |`);
}
