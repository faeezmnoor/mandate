// gen-decision-index <project-root> [--check]: docs/decisions/*.md frontmatter and H1 -> the table under <!-- gen-decision-index --> in docs/README.md (STANDARD.md §12).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { emitBlock, parseArgs } from "./lib/gen-common";
import { decisionRows, decisionTable } from "./lib/decision-index";

const { root, check } = parseArgs("gen-decision-index");
const dir = join(root, "docs/decisions");
const files = (existsSync(dir) ? readdirSync(dir) : []).map((name) => ({ name, text: readFileSync(join(dir, name), "utf8") }));
process.exit(emitBlock(root, "<!-- gen-decision-index -->", decisionTable(decisionRows(files)), check, "gen-decision-index"));
