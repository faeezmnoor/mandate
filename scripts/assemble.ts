// Test support: builds a project folder from templates/ with the placeholders filled (HARNESS.md §11: templates must pass the lint).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const repo = join(import.meta.dir, "..");
const today = () => new Date().toISOString().slice(0, 10);
export const repoVersion = () => readFileSync(join(repo, "VERSION"), "utf8").trim();

type Opts = { profile: "minimal" | "standard" | "full"; ui?: "yes" | "no"; db?: "yes" | "no"; version?: string };

function fill(text: string, o: Required<Opts>) {
  return text.replace(/`<version>`|<version>/g, o.version).replace(/`<commit>`|<commit>/g, "abc1234").replace(/<one link>/g, "[page](https://example.com/decision)").replace(/YYYY-MM-DD/g, today())
    .replace(/<?minimal\|standard\|full>?/g, o.profile)
    .replace(/\b(ui|UI):\s*<?yes\|no>?/g, `$1: ${o.ui}`).replace(/\b(db|DB):\s*<?yes\|no>?/g, `$1: ${o.db}`);
}

function put(dest: string, rel: string, text: string) {
  mkdirSync(dirname(join(dest, rel)), { recursive: true });
  writeFileSync(join(dest, rel), text);
}

function walk(dir: string, base = ""): string[] {
  return readdirSync(join(dir, base)).flatMap((n) => {
    const rel = join(base, n);
    return statSync(join(dir, rel)).isDirectory() ? walk(dir, rel) : [rel];
  });
}

export function assemble(dest: string, opts: Opts) {
  const o = { ui: "no", db: "no", version: repoVersion(), ...opts } as Required<Opts>;
  const t = join(repo, "templates");
  const rootOnly = o.profile === "minimal";
  for (const rel of walk(t)) {
    const isDocs = rel.startsWith("docs/") || rel.startsWith(".claude/");
    if (rootOnly && isDocs) continue;
    if (o.ui === "no" && (rel === "DESIGN.md" || rel.startsWith("docs/design/") || rel === "docs/product/flows.md")) continue;
    put(dest, rel, fill(readFileSync(join(t, rel), "utf8"), o));
  }
  put(dest, "LICENSE", "All rights reserved.\n");
  if (rootOnly) return;
  const d = today();
  put(dest, "CHANGELOG.md", `<!-- layer: records · status: living -->\n# Changelog\n`);
  put(dest, "docs/records/index.md", `<!-- layer: records · status: record -->\n# Records\n`);
  put(dest, "docs/architecture/code-map.md", `<!-- layer: knowledge · status: living · verified: ${d} · generated: src @ abc1234 -->\n# Code map\n`);
  if (o.db === "yes") put(dest, "docs/architecture/schema.md", `<!-- layer: knowledge · status: living · verified: ${d} · generated: migrations @ abc1234 -->\n# Schema\n`);
}
