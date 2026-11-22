// gen-changelog <project-root> [--check] [--from-json file]: merged PRs from `gh pr list` -> entries under "## Unreleased" in CHANGELOG.md (STANDARD.md §12).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { emit, parseArgs } from "./lib/gen-common";

type Pr = { number: number; title: string; mergedAt: string };
const { root, check, fromJson } = parseArgs("gen-changelog");

function loadPrs(): Pr[] {
  if (fromJson) return JSON.parse(readFileSync(fromJson, "utf8"));
  const p = Bun.spawnSync(["gh", "pr", "list", "--state", "merged", "--limit", "200", "--json", "number,title,mergedAt,body"], { cwd: root });
  if (p.exitCode !== 0) { console.error(`gen-changelog: gh pr list failed: ${p.stderr.toString().trim()}`); process.exit(2); }
  return JSON.parse(p.stdout.toString());
}

const file = join(root, "CHANGELOG.md");
const text = existsSync(file) ? readFileSync(file, "utf8") : "# Changelog\n";
const last = Math.max(0, ...[...text.matchAll(/PR #(\d+)/g)].map((m) => Number(m[1])));
const entries = loadPrs().filter((p) => p.number > last).sort((a, b) => a.number - b.number)
  .map((p) => `- ${p.mergedAt.slice(0, 10)} · ${p.title.replace(/\s+/g, " ").trim()} · PR #${p.number}`);

let next = text;
if (entries.length) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => /^## Unreleased\s*$/.test(l));
  if (at >= 0) {
    let end = lines.findIndex((l, i) => i > at && /^## /.test(l));
    if (end < 0) end = lines.length;
    while (end > at + 1 && lines[end - 1].trim() === "") end--;
    lines.splice(end, 0, ...entries);
    next = lines.join("\n");
  } else {
    const first = lines.findIndex((l) => /^## /.test(l));
    const block = ["## Unreleased", ...entries, ""];
    if (first < 0) next = text.replace(/\n*$/, "\n\n") + block.join("\n");
    else { lines.splice(first, 0, ...block); next = lines.join("\n"); }
  }
}
process.exit(emit(root, "CHANGELOG.md", next, check, "gen-changelog"));
