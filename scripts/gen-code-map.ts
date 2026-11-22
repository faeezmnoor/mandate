// gen-code-map <project-root> [--check]: repository files + git -> docs/architecture/code-map.md (STANDARD.md §9, §12).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { emit, header, normalise, parseArgs, shortCommit, today } from "./lib/gen-common";
import { buildGroups, codeFiles, renderCodeMap, structural } from "./lib/code-map";

const NAME = "gen-code-map";
const { root, check } = parseArgs(NAME);
const files = codeFiles(root);
if (!files.length) { console.error(`${NAME}: no TypeScript, JavaScript or Python files found under ${root}`); process.exit(1); }
const date = today();
const rel = "docs/architecture/code-map.md";
const content = renderCodeMap(buildGroups(root, files, date), header("repository and git", shortCommit(root)), date);
if (check) {
  // The activity section is informational: only the structural part is compared.
  const old = existsSync(join(root, rel)) ? readFileSync(join(root, rel), "utf8") : null;
  if (old !== null && normalise(structural(old)) === normalise(structural(content))) process.exit(0);
  console.error(`${NAME}: ${rel} is ${old === null ? "missing" : "out of date"}; run ${NAME} <project-root> and commit the result`);
  process.exit(1);
}
process.exit(emit(root, rel, content, false, NAME));
