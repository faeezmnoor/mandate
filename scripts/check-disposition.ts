#!/usr/bin/env bun
// check-disposition <project-root> <plan.md>: a plan's Disposition table (source, destination, action) against the tree (STANDARD.md §13 step 2).
import { existsSync, statSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import { Project, RULES } from "./lib/common";
import { checkDisposition } from "./lib/disposition";

const [rootArg, planArg] = process.argv.slice(2);
const root = rootArg ? resolve(rootArg) : "";
if (!root || !planArg || !existsSync(root) || !statSync(root).isDirectory()) {
  console.error("usage: check-disposition <project-root> <plan.md>");
  process.exit(2);
}
const abs = isAbsolute(planArg) ? planArg : existsSync(resolve(planArg)) ? resolve(planArg) : resolve(root, planArg);
if (!existsSync(abs)) { console.error(`check-disposition: plan not found: ${planArg}`); process.exit(2); }
const p = new Project(root);
if (!checkDisposition(p, relative(root, abs))) { console.error(`check-disposition: no Disposition table (source, destination, action) in ${planArg}`); process.exit(2); }
console.log("| file | line | rule | spec | level | message |\n| --- | --- | --- | --- | --- | --- |");
for (const f of p.findings) console.log(`| ${f.file} | ${f.line} | ${f.rule} | STANDARD.md ${RULES[f.rule]} | ${f.level} | ${f.msg} |`);
const fails = p.findings.filter((f) => f.level === "FAIL").length;
console.log(`\n${fails} FAIL`);
process.exit(fails ? 1 : 0);
