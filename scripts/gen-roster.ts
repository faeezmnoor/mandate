// gen-roster <project-root> [--check]: shared plugin agents plus .claude/agents -> the table under <!-- gen-roster --> in docs/README.md (STANDARD.md §12).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { emitBlock, frontmatter, parseArgs } from "./lib/gen-common";

type Row = { name: string; model: string; tier: string; kind: string };
const { root, check } = parseArgs("gen-roster");

/** The shared agents folder: $MANDATE_PLUGIN, else this repo when it is the plugin, else the installed mandate plugin. */
function sharedDir(): string | null {
  const env = process.env.MANDATE_PLUGIN;
  if (env) return existsSync(join(env, "agents")) ? join(env, "agents") : null;
  if (existsSync(join(root, ".claude-plugin/plugin.json")) && existsSync(join(root, "agents"))) return join(root, "agents");
  const base = join(homedir(), ".claude/plugins");
  if (!existsSync(base)) return null;
  for (const f of new Bun.Glob("**/mandate*/agents/*.md").scanSync({ cwd: base })) return dirname(join(base, f));
  return null;
}

function readAgents(dir: string | null): Omit<Row, "kind">[] {
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f) => {
    const { fm, body } = frontmatter(readFileSync(join(dir, f), "utf8"));
    const h1 = body.match(/^# (.+)$/m)?.[1] ?? "";
    const tier = fm.tier ?? h1.match(/\btier\s+([A-C])\b/i)?.[1].toUpperCase() ?? "-";
    return { name: fm.name ?? basename(f, ".md"), model: fm.model ?? "-", tier };
  });
}

const shared = readAgents(sharedDir());
const sharedNames = new Set(shared.map((a) => a.name));
const rows: Row[] = [
  ...shared.map((a) => ({ ...a, kind: "shared" })),
  ...readAgents(join(root, ".claude/agents")).map((a) => ({ ...a, kind: sharedNames.has(a.name) ? "override" : "specialist" })),
].sort((a, b) => a.name.localeCompare(b.name) || (a.kind === "override" ? -1 : 1) - (b.kind === "override" ? -1 : 1));

const table = ["| Agent | Model | Tier | Kind |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.name} | ${r.model} | ${r.tier} | ${r.kind} |`)];
process.exit(emitBlock(root, "<!-- gen-roster -->", table.join("\n"), check, "gen-roster"));
