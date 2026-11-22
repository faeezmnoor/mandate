// S03: every plugin agent and skill frontmatter parses as strict YAML; a skill description holds at most one "Not for"
// clause (a situation, never another tool) and stays under 600 characters (STANDARD.md §11). The checker is proven on failing samples first.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");

export function frontmatterProblems(text: string, name: string, kind: "agent" | "skill"): string[] {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return ["no frontmatter block"];
  let fm: unknown;
  try { fm = Bun.YAML.parse(m[1]); } catch (e) { return [`not strict YAML: ${(e as Error).message}`]; }
  if (!fm || typeof fm !== "object" || Array.isArray(fm)) return ["frontmatter is not a mapping"];
  const f = fm as Record<string, unknown>;
  const out: string[] = [];
  if (f.name !== name) out.push(`name is ${JSON.stringify(f.name)}, expected ${name}`);
  if (typeof f.description !== "string" || !f.description.trim()) out.push("description missing or not a string");
  else if (kind === "skill") {
    if (f.description.length >= 600) out.push(`description is ${f.description.length} characters, budget under 600`);
    if ((f.description.match(/\bNot for\b/g) ?? []).length > 1) out.push('description has more than one "Not for" clause');
    if (/\bDo NOT use\b/i.test(f.description)) out.push('description uses "Do NOT use"; write one "Not for" clause');
  }
  return out;
}

describe("the checker fails on planted defects", () => {
  const ok = 'description: "Does x. Use for x. Not for y."';
  test("an unquoted description with ': ' is not strict YAML", () =>
    expect(frontmatterProblems("---\nname: s\ndescription: The run: a, b. Not for y.\n---\n", "s", "skill")[0]).toMatch(/not strict YAML/));
  test("a wrong name", () => expect(frontmatterProblems(`---\nname: t\n${ok}\n---\n`, "s", "skill")).toHaveLength(1));
  test("a skill description with two \"Not for\" clauses", () =>
    expect(frontmatterProblems('---\nname: s\ndescription: "Use for x. Not for y. Not for z."\n---\n', "s", "skill")).toEqual(['description has more than one "Not for" clause']));
  test("a skill description that still says \"Do NOT use\"", () =>
    expect(frontmatterProblems('---\nname: s\ndescription: "Use for x. Do NOT use for y."\n---\n', "s", "skill")).toEqual(['description uses "Do NOT use"; write one "Not for" clause']));
  test("a skill description of 600 characters", () =>
    expect(frontmatterProblems(`---\nname: s\ndescription: "Not for ${"x".repeat(592)}"\n---\n`, "s", "skill")[0]).toMatch(/600 characters/));
  test("no frontmatter", () => expect(frontmatterProblems("# s\n", "s", "skill")).toEqual(["no frontmatter block"]));
  test("a well-formed skill passes", () => expect(frontmatterProblems(`---\nname: s\n${ok}\n---\n`, "s", "skill")).toEqual([]));
});

describe("plugin frontmatter", () => {
  for (const f of readdirSync(join(root, "agents")).filter((x) => x.endsWith(".md")))
    test(`agents/${f}`, () => expect(frontmatterProblems(readFileSync(join(root, "agents", f), "utf8"), f.slice(0, -3), "agent")).toEqual([]));
  for (const d of readdirSync(join(root, "skills")))
    test(`skills/${d}/SKILL.md`, () => expect(frontmatterProblems(readFileSync(join(root, "skills", d, "SKILL.md"), "utf8"), d, "skill")).toEqual([]));
});
