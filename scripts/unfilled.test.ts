// Rule H10, a template placeholder left unfilled (scripts/lib/unfilled.ts; HARNESS.md §11). Each case that never
// counts has a lookalike beside it that does, so a rule removed or widened fails here.
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Project } from "./lib/common";
import { readable, scan, unfilled } from "./lib/unfilled";
import { TEMPLATE_TOKENS } from "./lib/template-tokens";
import { OUT, extract, render } from "./gen-template-tokens";

const tokens = (s: string) => scan(s).map((h) => h.token);

describe("the scan", () => {
  test("a token in prose counts, with its line; a code span counts only when its whole text is one token", () => {
    expect(scan("first\nRun `<cmd>` then <date>.")).toEqual([{ line: 2, token: "<cmd>" }, { line: 2, token: "<date>" }]);
    expect(tokens("Run `bun <cmd> --watch` here.")).toEqual([]);
    expect(tokens("Run `` <cmd> `` here.")).toEqual(["<cmd>"]);
  });
  test("the join rule: tokens joined by - or . never count, even with no slash; a lone token does", () => {
    expect(tokens("A child is <epic-id>.<n> and a slice <id>-<slug>.")).toEqual([]);
    expect(tokens("A child is <epic-id>. Then <n> more.")).toEqual(["<epic-id>", "<n>"]);
  });
  test("the path rule: a token with / right before or after it never counts", () => {
    expect(tokens("Write docs/<date> and <date>/notes.md")).toEqual([]);
    expect(tokens("Write docs <date> and <date> notes.md")).toEqual(["<date>", "<date>"]);
  });
  test("the autolink rule: a URI or an e-mail address in brackets never counts", () => {
    expect(tokens("See <https://example.com/a> and <someone@example.com>.")).toEqual([]);
    expect(tokens("See <example com> and <someone at example>.")).toEqual(["<example com>", "<someone at example>"]);
  });
  test("the element, = and / rules hold in prose and in code spans alike", () => {
    for (const t of ["<h1>", '<meta name="x">', '<EmptyState title="x" />', "<input type=text>", "<br/>", "<title>"])
      expect([tokens(`In prose ${t} here.`), tokens(`In a span \`${t}\` here.`)], t).toEqual([[], []]);
    expect(tokens("In prose <heading one> and `<metadata name>` and `<EmptyState>`.")).toEqual(["<heading one>", "<metadata name>", "<EmptyState>"]);
  });
  test("comments, fences, frontmatter and link destinations never count", () => {
    expect(tokens("---\nx: <cmd>\n---\n<!-- <cmd> -->\n```\n<cmd>\n```\n[a](<cmd>) [b](docs/<cmd>.md)")).toEqual([]);
    expect(tokens("---\nx: 1\n---\n<cmd>")).toEqual(["<cmd>"]);
  });
});

describe("the files H10 reads", () => {
  test("a path with a segment starting _ is never read; the same path without it is", () => {
    expect(readable("docs/decisions/_brief.md", "")).toBe(false);
    expect(readable("docs/slices/_template/brief.md", "")).toBe(false);
    expect(readable("docs/slices/004-x/brief.md", "")).toBe(true);
  });
  test("in a slice folder only brief.md is read", () => {
    for (const f of ["notes.md", "plan.md", "gates.md", "spec.md"]) expect(readable(`docs/slices/004-x/${f}`, ""), f).toBe(false);
  });
  test("a decision record is read only while proposed; records and the archive never", () => {
    expect(readable("docs/decisions/0002-x.md", "---\nstatus: proposed\n---\n")).toBe(true);
    expect(readable("docs/decisions/0002-x.md", "---\nstatus: accepted\n---\n")).toBe(false);
    expect(readable("docs/records/slices/001-x/brief.md", "")).toBe(false);
    expect(readable("docs/_archive/STATE.md", "")).toBe(false);
    expect(readable("docs/product/brief.md", "")).toBe(true);
  });
});

describe("the vocabulary", () => {
  test("the committed list equals a fresh extraction (run: bun run scripts/gen-template-tokens.ts)", () => {
    expect(readFileSync(OUT, "utf8")).toBe(render(extract()));
  });
  test("the blind spot: template tokens that are element names never count; the set is pinned", () => {
    const all = extract(undefined, { elements: false }), counted = new Set(extract());
    expect(all.filter((t) => !counted.has(t))).toEqual(["<Object lifecycle>", "<address>", "<output>", "<title>"]);
  });
  test("a token outside the vocabulary never counts; one inside it does", () => {
    const d = mkdtempSync(join(tmpdir(), "h10-"));
    const put = (rel: string, t: string) => { mkdirSync(dirname(join(d, rel)), { recursive: true }); writeFileSync(join(d, rel), t); };
    expect(TEMPLATE_TOKENS.has("<sha>")).toBe(false);
    expect(TEMPLATE_TOKENS.has("<cmd>")).toBe(true);
    put("AGENTS.md", "# A\n<!-- mandate: 0.1.0 · profile: minimal -->\nA note on <sha>.\n");
    put("README.md", "# R\nRun `<cmd>`.\n");
    const p = new Project(d);
    unfilled(p);
    expect(p.findings.map((f) => `${f.file} ${f.level} ${f.msg}`)).toEqual(["README.md WARN 1 unfilled template placeholder, first `<cmd>`; replace each with this project's own text, or delete the line"]);
  });
});
