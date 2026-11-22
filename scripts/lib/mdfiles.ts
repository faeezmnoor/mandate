import { closeSync, openSync, readSync } from "node:fs";
import { Project } from "./common";

const SKIP = new Set(["node_modules", "dist", "fixtures"]);
// H1 to H8 skip files by extension only.
const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|mp4|mov)$/i;
// H9 always scans a file with one of these extensions, NUL byte or not.
const TEXT = /\.(md|markdown|mdx|txt|text|rst|adoc|csv|tsv|json|jsonc|json5|ya?ml|toml|ini|cfg|conf|env|xml|html?|css|scss|sass|less|svg|sql|graphql|prisma|ts|tsx|mts|cts|js|jsx|mjs|cjs|vue|svelte|astro|sh|bash|zsh|fish|ps1|py|rb|go|rs|java|kt|kts|swift|m|mm|c|h|cc|cpp|hpp|cs|php|pl|lua|dart|ex|exs|erl|hs|scala|clj|r|gradle|properties|lock|log|patch|diff|tf|hcl|dockerfile|gitignore|gitattributes|editorconfig)$/i;

/** The files a scan reads (STANDARD.md §12: the lint scans the whole repository, not only docs/). A folder that is not a repository, or has nothing tracked yet, is walked instead.
 *  kind "hygiene" (H1 to H8): every tracked Markdown file plus everything tracked under .github/ and .claude/, minus image, archive, font and video extensions; this repository's own scripts/fixtures/ hold deliberate violations and are skipped.
 *  kind "text" (H9): every tracked file, scripts/fixtures/ included (a walk skips only node_modules/ and dist/), unless it has no text extension and holds a NUL byte in its first 8,000 bytes. */
export function repoFiles(p: Project, kind: "hygiene" | "text" = "hygiene"): string[] {
  if (kind === "text") {
    const t = p.tracked();
    const list = t ? [...t] : p.walk(".", new Set(["node_modules", "dist"])).map((f) => f.replace(/^\.\//, ""));
    return list.filter((f) => (TEXT.test(f) ? readable(p, f) : textual(p, f)));
  }
  if (p.exists(".git")) {
    const r = Bun.spawnSync(["git", "-C", p.root, "ls-files", "-z", "--", "*.md", ".github/**", ".claude/**"]);
    const list = r.exitCode === 0 ? r.stdout.toString().split("\0").filter(Boolean) : [];
    if (list.length) return list.filter((f) => p.exists(f) && !f.startsWith("scripts/fixtures/")).filter((f) => !BINARY.test(f));
  }
  const root = p.walk(".", SKIP).map((f) => f.replace(/^\.\//, ""));
  const dotted = [".github", ".claude"].flatMap((d) => p.walk(d, SKIP));
  return [...new Set([...root.filter((f) => f.endsWith(".md")), ...dotted])].filter((f) => !BINARY.test(f));
}

/** The first 8,000 bytes of a readable file (git's own window for binary content); null for a missing, unreadable or folder entry. */
function head(p: Project, rel: string): Buffer | null {
  let fd: number | undefined;
  try {
    fd = openSync(p.path(rel), "r");
    const buf = Buffer.alloc(8000);
    return buf.subarray(0, readSync(fd, buf, 0, 8000, 0));
  } catch { return null; }
  finally { if (fd !== undefined) closeSync(fd); }
}
const readable = (p: Project, rel: string) => head(p, rel) !== null;

/** A readable file with no NUL byte in its first 8,000 bytes. A missing, unreadable or folder entry is not text. */
export function textual(p: Project, rel: string): boolean {
  const b = head(p, rel);
  return b !== null && !b.includes(0);
}
