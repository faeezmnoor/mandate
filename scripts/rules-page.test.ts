// The rules page, scripts/RULES.md, vendored into every project as .mandate/RULES.md (HARNESS.md §10, "The rules page").
// It stands alone for an agent that holds no other Mandate file, so it is held to a budget, cites each rule it states
// once, names every rule id of the lint, gives the EXPECT forms gate-check accepts, and carries its version line.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RULES } from "./lib/common";

const root = join(import.meta.dir, "..");
const RULES_PAGE = join(import.meta.dir, "RULES.md");
const VERSION_LINE = "<!-- mandate-rules-version: {{version}} -->";
const page = readFileSync(RULES_PAGE, "utf8");
const lines = page.replace(/\n$/, "").split("\n");
const harness = readFileSync(join(root, "HARNESS.md"), "utf8");

/** The text of HARNESS.md section n, from its "## n." heading to the next "## " heading. */
function section(n: string): string {
  const at = harness.search(new RegExp(`^## ${n}\\. `, "m"));
  if (at < 0) return "";
  const next = harness.slice(at + 1).search(/^## /m);
  return next < 0 ? harness.slice(at) : harness.slice(at, at + 1 + next);
}
/** The citations `(HARNESS.md §n, "Rule name")` of a text, in order. */
const citations = (text: string) =>
  [...text.matchAll(/\(HARNESS\.md §(\d+), "([^"]+)"\)/g)].map((m) => ({ n: m[1], name: m[2] }));
/** The body of the page section whose heading holds `title`, up to the next "## " heading. */
function pageSection(title: string): string {
  const at = lines.findIndex((l) => l.startsWith("## ") && l.includes(title));
  if (at < 0) return "";
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? undefined : end).join("\n");
}

describe("the rules page", () => {
  test("its first line is the version line the build fills", () => expect(lines[0]).toBe(VERSION_LINE));
  // 4,400 words: raised from 4,200 in slice 039's fix round, for the review's answers to what an agent holding only this
  // page would otherwise guess (where the full text is, the review file, the manual checks without hooks, the slice id).
  test("budget: at most 190 lines, no line over 600 characters, at most 4,400 words", () => {
    expect(lines.length).toBeLessThanOrEqual(190);
    expect(lines.filter((l) => l.length > 600)).toEqual([]);
    expect(page.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(4400);
  });
  test("every citation names a bold rule of that HARNESS.md section, and each rule is cited once", () => {
    const cs = citations(page);
    expect(cs.length).toBeGreaterThanOrEqual(40);
    const missing = cs.filter((c) => !section(c.n).includes(`**${c.name}.**`)).map((c) => `§${c.n} "${c.name}"`);
    expect(missing).toEqual([]);
    const seen = cs.map((c) => `§${c.n} ${c.name}`);
    expect(seen.filter((s, i) => seen.indexOf(s) !== i)).toEqual([]);
  });
  test("every rule id of the lint appears in its lint section", () => {
    const lint = pageSection("Lint rules");
    expect(lint).not.toBe("");
    expect(Object.keys(RULES).filter((id) => !new RegExp(`\\b${id}\\b`).test(lint))).toEqual([]);
  });
  test("the four EXPECT forms gate-check accepts appear verbatim", () => {
    for (const form of ["`exit N`", '`output contains "TEXT"`', "`0 failed`", "`zero failed`"]) expect(page).toContain(form);
  });
  test("it says where the full text lives, and at which version", () => {
    expect(page).toContain("HARNESS.md and FOUNDATIONS.md of Mandate {{version}}");
    expect(page).toContain("tag v{{version}}");
  });
  test("it gives Mandate's repository address as README.md's clone command does", () => {
    const readme = readFileSync(join(root, "README.md"), "utf8").match(/git clone (https:\/\/\S+)/)?.[1];
    expect(readme).toBeDefined();
    expect(page).toContain(`\`${readme!.replace(/\.git$/, "")}\``);
  });
  test("a review writes its file with exactly one verdict line in one of the two forms", () => {
    expect(page).toContain("`docs/records/reviews/<id>-<slug>-<review-lane>.md`");
    expect(page).toContain("exactly one line `VERDICT: APPROVE` or `VERDICT: BLOCK`");
  });
  test("the intake steps keep the order of the deliver skill's (a) to (f)", () => {
    const deliver = readFileSync(join(root, "skills/deliver/SKILL.md"), "utf8");
    const at = deliver.indexOf("(a) "), end = deliver.indexOf("Every dispatch cites the brief");
    const lettered = deliver.slice(at, end).split(/\([a-f]\) /).slice(1);
    const steps = pageSection("Intake").split("\n").filter((l) => /^[2-7]\. /.test(l));
    const keys = [/slice id/i, /new worktree/, /`Status: INTAKE`/, /reply/, /bookkeeper/, /planner/];
    const first = (parts: string[], k: RegExp) => parts.findIndex((p) => k.test(p));
    expect(lettered.length).toBe(6);
    expect(steps.length).toBe(6);
    expect(keys.map((k) => first(steps, k))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(keys.map((k) => first(lettered, k))).toEqual([0, 1, 2, 3, 4, 5]);
  });
  test("it holds no home path, no e-mail address and no name of another coding tool", () => {
    expect(page).not.toMatch(/\/Users\/|\/home\/[a-z]/);
    expect(page).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/);
    expect(page).not.toMatch(/\b(Codex|Cursor|Gemini|Copilot|Aider|Windsurf|Cline|OpenCode|GPT|Llama|Mistral)\b/);
    expect(page).not.toMatch(/\bonly\b[^.;]{0,40}\btested\b|\btested\b[^.;]{0,20}\bonly\b/i);
  });
});
