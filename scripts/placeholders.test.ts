// Placeholders that vanish when rendered: every tracked Markdown file outside scripts/fixtures/ and dist/ keeps each
// angle-bracket placeholder (<id>, <slug>, <path> …) inside a code span, a fenced block or an HTML comment, because a
// Markdown renderer reads it as an HTML tag and GitHub drops it (scripts/lib/placeholders.ts).
import { describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { frozen, prose, scan, tagHits } from "./lib/placeholders";

const root = join(import.meta.dir, "..");
const tokens = (s: string) => tagHits(s).map((h) => h.token);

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
    expect(tokens("# <id> · <slug> — brief")).toEqual([]);
    expect(tokens("# <id> · <slug> — briefs")).toEqual(["<id>", "<slug>"]);
  });
  test("frontmatter is not rendered as Markdown", () => {
    expect(tokens("---\nname: x\ndescription: Use for <thing>.\n---\n# T\n")).toEqual([]);
    expect(prose("---\na: <b>\n---\nc").split("\n").length).toBe(4);
  });
  test("a frozen record: an accepted decision, or a closed slice's folder", () => {
    expect(frozen(".", "docs/decisions/0001-x.md", "---\nstatus: accepted\n---\n<id>")).toBe(true);
    expect(frozen(".", "docs/decisions/0007-x.md", "---\nstatus: proposed\n---\n<id>")).toBe(false);
    const d = mkdtempSync(join(tmpdir(), "ph-"));
    mkdirSync(join(d, "s"));
    writeFileSync(join(d, "s/brief.md"), "# 001 · x — brief\nStatus: CLOSED. Merged.\n");
    writeFileSync(join(d, "s/spec.md"), "<name>\n");
    writeFileSync(join(d, "open.md"), "<name>\n");
    expect(scan(d, ["s/spec.md", "open.md"])).toEqual({ hits: ["open.md:1: <name>"], exempt: ["s/spec.md (1)"] });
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
