#!/usr/bin/env bun
// Builds the four files the scaffold vendors into .mandate/ (HARNESS.md §10, §11): mandate-check and gate-check, each one
// dependency-free file with its version banner, the rules page with its version filled, and VERSION.
// Usage: bun run scripts/build-lint-bundle.ts [outdir]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { isBuiltin } from "node:module";
import { Project } from "./lib/common";
import { ownerNames } from "./lib/technical";

const root = join(import.meta.dir, "..");

/** The names `root`'s docs/workflow.md declares under `owner-names:` (the same source as lint H6). */
export const declaredOwnerNames = (dir = root): string[] => ownerNames(new Project(dir));

/** One entry point bundled to `outdir/name` with a version banner; refuses a declared owner name or an external import. */
async function bundleOne(outdir: string, entry: string, name: string, banner: string, version: string, names: string[]) {
  const r = await Bun.build({
    entrypoints: [entry],
    outdir, naming: name, target: "bun", format: "esm", external: [],
    define: { __MANDATE_VERSION__: JSON.stringify(version) },
    banner: `// ${banner}: ${version}`,
  });
  if (!r.success) throw new Error(`bundle failed:\n${r.logs.join("\n")}`);
  const text = readFileSync(join(outdir, name), "utf8");
  refuseOwnerNames(text, name, names);
  const imports = [...text.matchAll(/^import\s.*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]).filter((s) => !isBuiltin(s) && s !== "bun");
  if (imports.length) throw new Error(`bundle has external imports: ${imports.join(", ")}`);
}
function refuseOwnerNames(text: string, name: string, names: string[]) {
  const lower = text.toLowerCase();
  if (names.some((n) => lower.includes(n.toLowerCase()))) throw new Error(`${name} contains an owner name declared in docs/workflow.md; refusing to write it`);
}

export async function buildBundle(outdir = join(root, "dist"), entry = join(import.meta.dir, "mandate-check.ts"), names = declaredOwnerNames(),
  gateEntry = join(import.meta.dir, "gate-check.ts"), rulesPage = join(import.meta.dir, "RULES.md")) {
  const version = readFileSync(join(root, "VERSION"), "utf8").trim();
  mkdirSync(outdir, { recursive: true });
  await bundleOne(outdir, entry, "mandate-check.mjs", "mandate-check-version", version, names);
  await bundleOne(outdir, gateEntry, "gate-check.mjs", "gate-check-version", version, names);
  const page = readFileSync(rulesPage, "utf8").replaceAll("{{version}}", version);
  refuseOwnerNames(page, "RULES.md", names);
  writeFileSync(join(outdir, "RULES.md"), page);
  writeFileSync(join(outdir, "VERSION"), version + "\n");
}

if (import.meta.main) await buildBundle(process.argv[2]);
