// Placeholders that vanish when rendered: every tracked Markdown file outside scripts/fixtures/ and dist/ keeps each
// angle-bracket placeholder (<id>, <slug>, <path> …) inside a code span, a fenced block or an HTML comment, because a
// Markdown renderer reads it as an HTML tag and GitHub drops it (scripts/lib/placeholders.ts).
import { describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { frozen, prose, scan, tagHits } from "./lib/placeholders";

const root = join(import.meta.dir, "..");
const tokens = (s: string, file = "") => tagHits(s, file).map((h) => h.token);
const put = (d: string, rel: string, text: string) => { mkdirSync(join(d, dirname(rel)), { recursive: true }); writeFileSync(join(d, rel), text); };

describe("the checker, on samples", () => {
  test("a bare placeholder is a hit, with its line", () => {
    expect(tagHits("first\nA slice lives in docs/slices/<id>-<slug>/.")).toEqual([{ line: 2, token: "<id>" }, { line: 2, token: "<slug>" }]);
    expect(tokens("Do: <three to six lines>. Then </id> closes.")).toEqual(["<three to six lines>", "</id>"]);
  });
  test("a placeholder in a code span is not, whatever the backtick run", () => {
    expect(tokens("A slice lives in `docs/slices/<id>-<slug>/`.")).toEqual([]);
    expect(tokens("Write ``a `tick` and <id>`` here.")).toEqual([]);
    expect(tokens("An unclosed ` leaves <id> bare.")).toEqual(["<id>"]);
    expect(tokens("A span `ends\n\nat a blank line` <id>")).toEqual(["<id>"]);
  });
  test("a placeholder in a fenced block is not, backtick or tilde, indented or not", () => {
    expect(tokens("```bash\nmv docs/slices/<id>-<slug>/ x\n```\nafter")).toEqual([]);
    expect(tokens("1. Step\n   ~~~\n   <id>\n   ~~~\n")).toEqual([]);
    expect(tokens("```\n<id>\n```\n<slug>")).toEqual(["<slug>"]);
  });
  test("a placeholder in an HTML comment is not, on one line or across lines", () => {
    expect(tokens("<!-- layer: knowledge · <id> -->")).toEqual([]);
    expect(tokens("<!--\n<id>\n-->\n<slug>")).toEqual(["<slug>"]);
  });
  test("an autolink, a link destination, a comparison or an escaped bracket is not a tag", () => {
    expect(tokens("See <https://example.com/a> and <someone@example.com>.")).toEqual([]);
    expect(tokens("[00NN](decisions/00NN-<slug>.md) and [x](<a b.md>)")).toEqual([]);
    expect(tokens("when a < b and c > d, or x<3, or <A|B|C>, or <..>, or <e.g. Bun 1.x>")).toEqual([]);
    expect(tokens("a literal \\<id> here")).toEqual([]);
  });
  test("an allowed tag passes only when allowed; no tag is allowed today", () => {
    expect(tokens("<details><summary>More</summary>text</details>")).toEqual(["<details>", "<summary>", "</summary>", "</details>"]);
  });
  test("a table cell: bare is a hit, a code span is not and leaves one cell", () => {
    expect(tokens("| docs/slices/<id>-<slug>/ | knowledge |")).toEqual(["<id>", "<slug>"]);
    const row = "| `docs/slices/<id>-<slug>/` | knowledge |";
    expect(tokens(row)).toEqual([]);
    expect(row.split("|").length - 2).toBe(2);
  });
  test("a heading: bare is a hit unless it is a title left by ruling; a code span is not", () => {
    expect(tokens("## Moves to docs/<path>")).toEqual(["<path>"]);
    expect(tokens("## Moves to `docs/<path>`")).toEqual([]);
    expect(tokens("# <id> · <slug> — brief", "docs/slices/_template/brief.md")).toEqual([]);
    expect(tokens("# <id> · <slug> — briefs", "docs/slices/_template/brief.md")).toEqual(["<id>", "<slug>"]);
  });
  test("a left title is exempt in the file it belongs to", () => {
    expect(tokens("# Roadmap — <project>", "templates/docs/roadmap.md")).toEqual([]);
    expect(tokens("# <id> · <slug> — brief", "docs/example/unitconv/docs/slices/_template/brief.md")).toEqual([]);
    expect(tokens("x\n## <Component>", "docs/design/components.md")).toEqual([]);
  });
  test("a left title in any other file is a hit, by path and line together", () => {
    expect(tokens("# Roadmap — <project>", "HARNESS.md")).toEqual(["<project>"]);
    expect(tokens("# Roadmap — <project>", "CONTRIBUTING.md")).toEqual(["<project>"]);
    expect(tokens("# <id> · <slug> — brief", "docs/slices/_template/spec.md")).toEqual(["<id>", "<slug>"]);
    expect(tokens("# <id> · <slug> — brief")).toEqual(["<id>", "<slug>"]);
  });
  test("a broken link, whose destination holds a space, leaves its placeholder bare", () => {
    expect(tokens("[x](docs/<id> y)")).toEqual(["<id>"]);
    expect(tokens("[x](docs/<id>\ny)")).toEqual(["<id>"]);
    expect(tokens('[x](docs/<id> "a title") and [y](docs/<slug> (t))')).toEqual([]);
  });
  test("frontmatter is not rendered as Markdown", () => {
    expect(tokens("---\nname: x\ndescription: Use for <thing>.\n---\n# T\n")).toEqual([]);
    expect(prose("---\na: <b>\n---\nc").split("\n").length).toBe(4);
  });
  test("a frozen record: an accepted decision, or a closed slice's folder", () => {
    expect(frozen(".", "docs/decisions/0001-x.md", "---\nstatus: accepted\n---\n<id>")).toBe(true);
    expect(frozen(".", "docs/decisions/0007-x.md", "---\nstatus: proposed\n---\n<id>")).toBe(false);
    const d = mkdtempSync(join(tmpdir(), "ph-")), ex = "docs/example/u/";
    put(d, "docs/workflow.md", "- examples: [docs/example/u]\n");
    for (const s of ["docs/slices/001-x/", "docs/records/slices/001-x/", ex + "docs/records/slices/001-x/"]) {
      put(d, s + "brief.md", "<!-- h -->\n# 001 · x — brief\nStatus: CLOSED. Merged.\n");
      put(d, s + "spec.md", "<name>\n");
    }
    put(d, "open.md", "<name>\n");
    const files = ["docs/slices/001-x/spec.md", "docs/records/slices/001-x/spec.md", ex + "docs/records/slices/001-x/spec.md", "open.md"];
    expect(scan(d, files)).toEqual({ hits: ["open.md:1: <name>"], exempt: files.slice(0, 3).map((f) => `${f} (1)`) });
    expect(frozen(d, ex + "docs/decisions/0001-x.md", "---\nstatus: accepted\n---\n<id>")).toBe(true);
  });
  test("status accepted exempts only a decision record directly under docs/decisions/", () => {
    const d = mkdtempSync(join(tmpdir(), "ph-"));
    expect(frozen(d, "docs/guide.md", "---\nstatus: accepted\n---\ndocs/slices/<id>-<slug>/")).toBe(false);
    expect(frozen(d, "docs/decisions/old/0001-x.md", "---\nstatus: accepted\n---\n<id>")).toBe(false);
    expect(frozen(d, "docs/decisions/0001-x.md", "---\nstatus: superseded\n---\n<id>")).toBe(false);
  });
  test("a status that only starts with accepted is not accepted", () => {
    const d = mkdtempSync(join(tmpdir(), "ph-"));
    expect(frozen(d, "docs/decisions/0001-x.md", "---\nstatus: accepted-draft\n---\n<id>")).toBe(false);
    expect(frozen(d, "docs/decisions/0001-x.md", "---\nstatus: accepted, then edited\n---\n<id>")).toBe(false);
  });
  test("a closed slice: a slice folder whose brief says Status: CLOSED on the line under its title", () => {
    const d = mkdtempSync(join(tmpdir(), "ph-"));
    put(d, "docs/product/brief.md", "# Product brief\nStatus: CLOSED briefs are moved.\n<id>\n");
    put(d, "docs/product/flows.md", "<id>\n");
    put(d, "docs/slices/002-y/brief.md", "# 002 · y — brief\nStatus: PLANNING.\n\nQuoted:\nStatus: CLOSED. Merged.\n");
    put(d, "docs/slices/002-y/spec.md", "<id>\n");
    put(d, "docs/slices/003-z/brief.md", "# 003 · z — brief\nStatus: CLOSED-pending.\n");
    put(d, "docs/slices/003-z/spec.md", "<id>\n");
    for (const f of ["docs/product/brief.md", "docs/product/flows.md", "docs/slices/002-y/spec.md", "docs/slices/003-z/spec.md"])
      expect([f, frozen(d, f, "<id>\n")]).toEqual([f, false]);
  });
});

describe("the repository", () => {
  test("no tracked Markdown file holds a placeholder a renderer would drop", () => {
    const r = Bun.spawnSync(["git", "-C", root, "ls-files", "-z", "--", "*.md"]);
    expect(r.exitCode).toBe(0);
    const files = r.stdout.toString().split("\0").filter((f) => f && !/^(scripts\/fixtures|dist)\//.test(f));
    expect(files.length).toBeGreaterThan(100);
    expect(scan(root, files).hits).toEqual([]);
  });
});
