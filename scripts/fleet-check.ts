#!/usr/bin/env bun
// fleet-check: one row per repository: declared standard version, vendored bundle version, lint result under the
// repository's own bundle and under this plugin's current bundle, and STATE.md's verified age in days (STANDARD.md §12;
// stands in for gen-fleet until FLEET.md is built), and the `models-verified:` date of docs/workflow-models.md,
// warning past 90 days (a model upgrade is a harness-audit trigger, STANDARD.md §12). Read-only.
// Usage: bun scripts/fleet-check.ts <file listing one repository path per line> | <repository path>...
// The list file stays outside the repository (it holds home paths). Exit 2 on bad arguments; otherwise 0 (a report).
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { Project, readDeclaration } from "./lib/common";

const PLUGIN_BUNDLE = join(import.meta.dir, "../dist/standard-check.mjs");
const args = process.argv.slice(2);
if (!args.length) { console.error("usage: bun scripts/fleet-check.ts <list-file | repository path...>"); process.exit(2); }
const repos = args.length === 1 && existsSync(args[0]) && statSync(args[0]).isFile()
  ? readFileSync(args[0], "utf8").split("\n").map((l) => l.replace(/#.*$/, "").trim()).filter(Boolean)
  : args;
const today = process.env.STANDARD_GEN_DATE ?? new Date().toISOString().slice(0, 10);
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const MODELS = process.env.STANDARD_MODELS_FILE ?? join(import.meta.dir, "../docs/workflow-models.md");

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

function bundleVersion(repo: string): string {
  const v = join(repo, ".standard/VERSION");
  if (existsSync(v)) return readFileSync(v, "utf8").trim();
  const b = join(repo, ".standard/standard-check.mjs");
  return existsSync(b) ? readFileSync(b, "utf8").match(/standard-check-version: (\S+)/)?.[1] ?? "unknown" : "none";
}

console.log(modelsLine(existsSync(MODELS) ? readFileSync(MODELS, "utf8") : "", today) + "\n");
console.log(`| repository | declared | bundle | lint (own bundle) | lint (current ${readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim()}) | STATE age (days) |`);
console.log("| --- | --- | --- | --- | --- | --- |");
for (const raw of repos) {
  const repo = resolve(raw);
  if (!existsSync(repo) || !statSync(repo).isDirectory()) { console.log(`| ${basename(repo)} | missing | — | — | — | — |`); continue; }
  const dec = readDeclaration(new Project(repo));
  const verified = (existsSync(join(repo, "STATE.md")) ? readFileSync(join(repo, "STATE.md"), "utf8") : "").match(/^verified:\s*(\d{4}-\d{2}-\d{2})/m)?.[1];
  console.log(`| ${basename(repo)} | ${dec.version ?? "none"} | ${bundleVersion(repo)} | ${lint(join(repo, ".standard/standard-check.mjs"), repo)} | ${lint(PLUGIN_BUNDLE, repo)} | ${verified ? days(verified, today) : "no verified line"} |`);
}
