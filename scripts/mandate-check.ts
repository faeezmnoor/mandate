#!/usr/bin/env bun
// mandate-check: Structure, Budgets, Entry, State, Single source of truth, Technical, Agents and skills, and Hygiene groups (HARNESS.md §11; detail in scripts/README-lint.md). Usage: bun run scripts/mandate-check.ts [project-root] [--deny-list <file>]
import { resolve, join } from "node:path";
import { existsSync, statSync, readFileSync } from "node:fs";
import { EMBEDDED_VERSION } from "./lib/version";
import { Project, RULES } from "./lib/common";
import { structure } from "./lib/structure";
import { budgets } from "./lib/budgets";
import { hygiene } from "./lib/hygiene";
import { entry } from "./lib/entry";
import { state } from "./lib/state";
import { onehome } from "./lib/onehome";
import { technical } from "./lib/technical";
import { dispositionAll } from "./lib/disposition";
import { agentsAndSkills } from "./lib/agents";
import { denyList, readDenyList, type DenyTerm } from "./lib/denylist";
if (process.argv.includes("--version")) {
  console.log(EMBEDDED_VERSION ?? readFileSync(join(import.meta.dir, "../VERSION"), "utf8").trim());
  process.exit(0);
}
const args = process.argv.slice(2);
const dl = args.indexOf("--deny-list");
const denyFile = dl >= 0 ? resolve(args.splice(dl, 2)[1] ?? "") : null;
let denyTerms: DenyTerm[] | null = null;
if (denyFile) {
  try { if (!statSync(denyFile).isFile()) throw new Error(); denyTerms = readDenyList(denyFile); }
  catch { console.error(`mandate-check: --deny-list needs a readable file: ${denyFile}`); process.exit(2); }
}
const root = resolve(args[0] ?? ".");
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`mandate-check: project root not found or not a directory: ${root}\nUsage: bun run scripts/mandate-check.ts [project-root] [--deny-list <file>]`);
  process.exit(2);
}
const p = new Project(root);
structure(p);
budgets(p);
entry(p);
state(p);
onehome(p);
technical(p);
dispositionAll(p);
agentsAndSkills(p);
hygiene(p);
if (denyTerms) denyList(p, denyTerms);
const rows = p.findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
console.log("| file | line | rule | spec | level | message |");
console.log("| --- | --- | --- | --- | --- | --- |");
for (const f of rows) console.log(`| ${f.file} | ${f.line} | ${f.rule} | HARNESS.md ${RULES[f.rule]} | ${f.level} | ${f.msg} |`);
const fails = rows.filter((f) => f.level === "FAIL").length;
console.log(`\n${fails} FAIL, ${rows.length - fails} WARN`);
process.exit(fails ? 1 : 0);
