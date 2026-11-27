import { Project, readDeclaration } from "./common";
import { entries } from "./declared";

// Agents and skills group A1–A4 (HARNESS.md §10; detail in scripts/README-lint.md).
// The shared roster and skills, by name. scripts/agents-lint.test.ts keeps these lists equal to agents/ and skills/.
export const SHARED_ROLES = ["bookkeeper", "builder", "challenger", "debugger", "designer", "planner", "qa", "reviewer", "search"];
export const SHARED_SKILLS = ["audit-instructions", "audit-memory", "audit-skills", "bookkeeping", "build-wave", "cold-start", "council",
  "deliver", "design-process", "fix-pass", "gates", "improve", "new-project", "review"];

/** The shared name a local name overrides, like with like: a local agent against the shared roles, a local skill against the
 *  shared skills. The whole name, or the name after one project prefix up to the first hyphen; never a prefix or substring match.
 *  A specialist the repository declares under `specialists:` in docs/workflow.md (lower case) is never an override, unless
 *  its name is a shared role's own name: a shared role cannot be declared a specialist. */
export function sharedName(local: string, kind: "agent" | "skill", specialists: Set<string> = new Set()): string | null {
  const n = local.toLowerCase();
  const i = n.indexOf("-");
  const shared = new Set(kind === "agent" ? SHARED_ROLES : SHARED_SKILLS);
  if (kind === "agent" && specialists.has(n) && !shared.has(n)) return null;
  if (shared.has(n)) return n;
  return i > 0 && shared.has(n.slice(i + 1)) ? n.slice(i + 1) : null;
}

/** Lines after a leading `---` frontmatter block (the whole file when there is none). */
function bodyLines(text: string): number {
  const m = text.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
  const body = m ? text.slice(m[0].length) : text;
  if (body === "") return 0;
  const n = body.split("\n").length;
  return body.endsWith("\n") ? n - 1 : n;
}

export function agentsAndSkills(p: Project) {
  const profile = readDeclaration(p).profile;
  const declared = new Set(entries(p, "local-overrides").map((s) => s.toLowerCase()));
  const specialists = new Set(entries(p, "specialists").map((s) => s.toLowerCase()));
  const strict = profile === "standard" || profile === "full";
  const agents = p.walk(".claude/agents").filter((f) => /^\.claude\/agents\/[^/]+\.md$/.test(f) && !f.endsWith("/README.md"));
  const skills = p.walk(".claude/skills").filter((f) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f));
  const local = [...agents.map((f) => ({ f, name: f.split("/")[2].replace(/\.md$/, ""), kind: "agent" as const })),
    ...skills.map((f) => ({ f, name: f.split("/")[2], kind: "skill" as const }))];
  const wf = p.exists("docs/workflow.md") ? p.read("docs/workflow.md").split("\n") : [];
  const at = wf.findIndex((l) => /^\s*(?:[-*]\s+)?specialists:/i.test(l)) + 1;
  for (const n of specialists) if (SHARED_ROLES.includes(n))
    p.add("docs/workflow.md", at, "A1", strict ? "FAIL" : "WARN", `${n} is a shared role and cannot be declared under specialists:; declare a local copy under local-overrides: instead`);
  for (const { f, name, kind } of local) {
    const shared = sharedName(name, kind, specialists);
    const n = p.lines(f);
    if (shared && n > 40 && !declared.has(name.toLowerCase()))
      p.add(f, 41, "A1", strict ? "FAIL" : "WARN",
        `local ${kind} ${name} overrides the shared ${shared} and has ${n} lines, budget 40; move project rules to the references file docs/workflow.md names, or declare it under local-overrides: in docs/workflow.md`);
    if (!shared && kind === "agent" && n > 80) p.add(f, 81, "A2", "WARN", `specialist ${name} has ${n} lines, budget 80; move method detail to a references file it reads`);
    if (kind === "skill") { const b = bodyLines(p.read(f)); if (b > 150) p.add(f, 1, "A3", "WARN", `skill body has ${b} lines, budget 150; move detail to references/`); }
  }
  if (strict) undeclared(p, agents, specialists, at);
}

/** A4 (WARN, Standard and Full): a local agent that is neither an override of a shared role (A1's name match) nor declared
 *  under `specialists:` in docs/workflow.md, and a declared specialist whose .claude/agents/<name>.md does not exist. */
function undeclared(p: Project, agents: string[], specialists: Set<string>, at: number) {
  const have = new Set<string>();
  for (const f of agents) {
    const name = f.split("/")[2].replace(/\.md$/, "");
    have.add(name.toLowerCase());
    if (!specialists.has(name.toLowerCase()) && !sharedName(name, "agent"))
      p.add(f, 1, "A4", "WARN", `local agent ${name} is neither a declared specialist nor an override of a shared role; declare it under specialists: in docs/workflow.md`);
  }
  for (const n of specialists) if (!SHARED_ROLES.includes(n) && !have.has(n))
    p.add("docs/workflow.md", at, "A4", "WARN", `${n} is declared under specialists: in docs/workflow.md, but .claude/agents/${n}.md does not exist`);
}
