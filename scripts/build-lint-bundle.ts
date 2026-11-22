#!/usr/bin/env bun
// Bundles standard-check into one dependency-free file for vendoring (STANDARD.md §11, §12). Usage: bun run scripts/build-lint-bundle.ts [outdir]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { isBuiltin } from "node:module";
import { Project } from "./lib/common";
import { ownerNames } from "./lib/technical";

const root = join(import.meta.dir, "..");

/** The names `root`'s docs/workflow.md declares under `owner-names:` (the same source as lint H6). */
export const declaredOwnerNames = (dir = root): string[] => ownerNames(new Project(dir));

export async function buildBundle(outdir = join(root, "dist"), entry = join(import.meta.dir, "standard-check.ts"), names = declaredOwnerNames()) {
  const version = readFileSync(join(root, "VERSION"), "utf8").trim();
  mkdirSync(outdir, { recursive: true });
  const r = await Bun.build({
    entrypoints: [entry],
    outdir, naming: "standard-check.mjs", target: "bun", format: "esm", external: [],
    define: { __STANDARD_VERSION__: JSON.stringify(version) },
    banner: `// standard-check-version: ${version}`,
  });
  if (!r.success) throw new Error(`bundle failed:\n${r.logs.join("\n")}`);
  const out = join(outdir, "standard-check.mjs");
  const text = readFileSync(out, "utf8");
  const lower = text.toLowerCase();
  if (names.some((n) => lower.includes(n.toLowerCase()))) throw new Error("bundle contains an owner name declared in docs/workflow.md; refusing to write it");
  const imports = [...text.matchAll(/^import\s.*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]).filter((s) => !isBuiltin(s) && s !== "bun");
  if (imports.length) throw new Error(`bundle has external imports: ${imports.join(", ")}`);
  writeFileSync(join(outdir, "VERSION"), version + "\n");
}

if (import.meta.main) await buildBundle(process.argv[2]);
