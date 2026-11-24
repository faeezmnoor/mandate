// dispatch-guard.sh (PreToolUse Agent|Task): the prompt cites an existing docs/slices/<id>-<slug>/brief.md
// whose realpath is under cwd or a worktree of its repository, and carries a "Tier: A|B|C" marker.
import { describe, expect, test } from "bun:test";
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run, sh, tmp } from "./testkit";

// A stand-in filled brief: a title alone would be an empty brief, which the guard refuses.
const BODY = "# brief\nGoal: test.\n";
const cwd = tmp("dg-");
for (const p of ["docs/slices/002-x", "xdocs/slices/x", "other/x", "docs/slices/x"]) {
  mkdirSync(join(cwd, p), { recursive: true });
  writeFileSync(join(cwd, p, "brief.md"), BODY);
}
const agent = (prompt: unknown, tool = "Agent", dir = cwd) => ({ tool_name: tool, cwd: dir, tool_input: { prompt } });
const guard = (payload: unknown) => run("dispatch-guard.sh", payload);
const ok = "Role: builder\nTier: B\nRead docs/slices/002-x/brief.md";

describe("dispatch-guard", () => {
  test("allows brief and tier", () => expect(guard(agent(ok)).code).toBe(0));
  test("accepts the older tool name Task", () => expect(guard(agent(ok, "Task")).code).toBe(0));
  test("refuses an unbriefed Task dispatch", () => expect(guard(agent("do it", "Task")).code).toBe(2));
  test("passes non-Agent payloads through", () => expect(guard({ tool_name: "Bash", tool_input: { command: "ls" } }).code).toBe(0));
  test("allows quoted, backticked and absolute brief paths", () => {
    for (const p of ['"docs/slices/x/brief.md"', "`docs/slices/x/brief.md`", "(docs/slices/x/brief.md)", "docs/slices/x/brief.md.", join(cwd, "docs/slices/x/brief.md")])
      expect(guard(agent(`Tier: A\nRead ${p}`)).code).toBe(0);
  });
  // The brief template's first line carries the tier mid-line.
  test("allows the brief template's first line", () => {
    for (const first of ["Role: builder for 002-x. Tier: A because it touches safety hooks. Model: opus.",
      "Role: builder for X. Tier: B because it touches hooks. Read docs/slices/002-x/brief.md", "Role: x;Tier:C"])
      expect(guard(agent(`${first}\nRead docs/slices/002-x/brief.md`)).code).toBe(0);
  });
  test("resolves .. before the check: a path that stays inside cwd passes", () =>
    expect(guard(agent("Tier: A\nRead docs/slices/x/../002-x/brief.md")).code).toBe(0));
  // Realpath must be under cwd or under a worktree of cwd's repository.
  const outside = tmp("dg-out-");
  mkdirSync(join(outside, "docs/slices/x"), { recursive: true });
  writeFileSync(join(outside, "docs/slices/x/brief.md"), BODY);
  writeFileSync(join(outside, "brief.md"), BODY);
  symlinkSync(join(outside, "docs/slices/x"), join(cwd, "docs/slices/link"));
  mkdirSync(join(cwd, "docs/slices/flinkdir"), { recursive: true });
  symlinkSync(join(outside, "brief.md"), join(cwd, "docs/slices/flinkdir/brief.md"));
  const escapes: [string, string][] = [
    ["an absolute path outside cwd", join(outside, "docs/slices/x/brief.md")],
    ["a relative path through a symlinked directory", "docs/slices/link/brief.md"],
    ["a brief that is itself a symlink out of cwd", "docs/slices/flinkdir/brief.md"],
    ["a traversal to a brief that exists outside cwd", `docs/slices/../../../${outside.split("/").pop()}/docs/slices/x/brief.md`],
  ];
  for (const [name, p] of escapes) test(`refuses ${name}`, () => {
    const r = guard(agent(`Tier: A\nRead ${p}`));
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [dispatch-guard]");
  });
  test("allows a brief in a sibling worktree of cwd's repository, refuses one outside the repository", () => {
    const base = tmp("dg-wt-");
    const main = join(base, "main");
    mkdirSync(main);
    sh(main, "git init -q -b main && git commit -q --allow-empty -m x && git worktree add -q ../wt -b slice/x");
    mkdirSync(join(base, "wt/docs/slices/x"), { recursive: true });
    writeFileSync(join(base, "wt/docs/slices/x/brief.md"), BODY);
    expect(guard(agent(`Tier: A\nRead ${join(base, "wt/docs/slices/x/brief.md")}`, "Agent", main)).code).toBe(0);
    expect(guard(agent(`Tier: A\nRead ${join(outside, "docs/slices/x/brief.md")}`, "Agent", main)).code).toBe(2);
  });
  const refused: [string, string][] = [
    ["nothing", "do it"],
    ["brief without tier", "read docs/slices/002-x/brief.md"],
    ["tier without brief", "Tier: B\ngo"],
    ["bad tier", "docs/slices/002-x/brief.md\nTier: D"],
    ["tier mid-line", "Read docs/slices/002-x/brief.md. NoTier: A"],
    ["tier inside a word", "docs/slices/002-x/brief.md\nTier: Abc"],
    ["tier glued to a word", "docs/slices/002-x/brief.md\nxTier: A"],
    ["NoTier: Abc", "docs/slices/002-x/brief.md NoTier: Abc"],
    ["not brief.md", "see docs/slices/x/notbrief.mdx\nTier: A"],
    ["brief.mdx", "see docs/slices/x/brief.mdx\nTier: A"],
    ["URL", "https://evil/docs/slices/x/brief.md\nTier: C"],
    ["prefixed dir", "xdocs/slices/x/brief.md\nTier: A"],
    ["not under docs/slices", "other/x/brief.md\nTier: A"],
    ["traversal", "docs/slices/../../etc/brief.md\nTier: A"],
    ["missing file", "docs/slices/nope/brief.md\nTier: A"],
  ];
  for (const [name, prompt] of refused) test(`refuses: ${name}`, () => {
    const r = guard(agent(prompt));
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [dispatch-guard]");
  });
  // The refusals name the brief by the slice's folder, docs/slices/<id>-<slug>/ (HARNESS.md §7).
  test("a refusal for a missing brief path names the slice's folder in full", () =>
    expect(guard(agent("Tier: B\ngo")).err).toContain("prompt cites no docs/slices/<id>-<slug>/brief.md path"));
  // A27: a read-only dispatch with no open slice (cold-start, audits) passes on its first line plus a tier.
  const empty = tmp("dg-ro-");
  const ro = (prompt: string, subagent_type?: string) =>
    guard({ tool_name: "Agent", cwd: empty, tool_input: { prompt, ...(subagent_type ? { subagent_type } : {}) } });
  const RO = "Brief: none (read-only)";
  const READONLY_TYPES = ["search", "Explore", "claude-code-guide", "mandate:search", "mandate:reviewer", "mandate:challenger", "mandate:qa"];
  test("read-only: allows the first line plus a tier for each read-only subagent type, with no slice brief anywhere", () => {
    for (const t of READONLY_TYPES) expect(ro(`${RO}\nTier: C\nWhat is live?`, t).code).toBe(0);
    expect(ro(`${RO}\r\nTier: C\nAnswer three questions.`, "mandate:search").code).toBe(0);
  });
  test("read-only: allows a Role: line naming reviewer, challenger, qa or search", () => {
    for (const r of ["Role: reviewer (goal alignment review lane).", "Role: challenger", "role: QA", "Role: search. What is live?"])
      expect(ro(`${RO}\nTier: A\n${r}`).code).toBe(0);
  });
  test("read-only: a lookalike word is not a role (whole-word predicate)", () =>
    expect(ro(`${RO}\nTier: C\nList the rebuilders and debuggers mentioned in docs.`, "mandate:search").code).toBe(0));
  const roRefused: [string, string, string?][] = [
    ["names the builder role", `${RO}\nTier: B\nRole: builder for 001.`],
    ["names the designer role in another case", `${RO}\nTier: B\nYou are the Designer.`, "mandate:reviewer"],
    ["names a prefixed debugger override", `${RO}\nTier: B\nAct as abc-debugger.`, "Explore"],
    ["a mandate builder subagent type", `${RO}\nTier: B\nDo it.`, "mandate:builder"],
    ["a mandate suffixed type", `${RO}\nTier: C\nWhat is live?`, "mandate:search-x"],
    ["a designer subagent type", `${RO}\nTier: B\nDo it.`, "designer"],
    ["no read-only type and no role line", `${RO}\nTier: C\nAnswer three questions.`],
    ["a general-purpose type told to write", `${RO}\nTier: B\nImplement the change, write the files and commit.`, "general-purpose"],
    ["the bookkeeper type", `${RO}\nTier: C\nUpdate STATE.md.`, "mandate:bookkeeper"],
    ["a lookalike type", `${RO}\nTier: C\nWhat is live?`, "Explorer"],
    ["a type under another plugin prefix", `${RO}\nTier: C\nWhat is live?`, "other:search"],
    ["a role line naming the planner", `${RO}\nTier: A\nRole: planner`],
    ["a lookalike role", `${RO}\nTier: C\nRole: searcher`],
    ["a hyphenated role", `${RO}\nTier: C\nRole: qa-fixer`],
    ["a read-only role named outside a Role: line", `${RO}\nTier: C\nYou are the reviewer.`],
    ["no tier line", `${RO}\nWhat is live?`, "mandate:search"],
    ["the marker not on the first line", `Look around.\n${RO}\nTier: C`, "mandate:search"],
    ["a marker with trailing words", `${RO} please\nTier: C`, "mandate:search"],
    ["a marker without read-only", "Brief: none\nTier: C", "mandate:search"],
    ["a marker with a different case", "brief: none (read-only)\nTier: C", "mandate:search"],
  ];
  for (const [name, prompt, type] of roRefused) test(`read-only: refuses ${name}`, () => {
    const r = ro(prompt, type);
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [dispatch-guard]");
  });
  test("read-only: the refusal of a writing role names the slice's brief in full", () =>
    expect(ro(`${RO}\nTier: B\nRole: builder for 001.`).err).toContain("cite a docs/slices/<id>-<slug>/brief.md"));
  // A session started in the folder above the repositories resolves a relative brief path against each worktree
  // of a repository directly under it, and the refusal names every path it tried.
  test("resolves a relative brief path against the worktrees of repositories directly under cwd", () => {
    const base = tmp("dg-parent-");
    sh(join(base, "."), "mkdir repo && cd repo && git init -q -b main && git commit -q --allow-empty -m x && git worktree add -q ../repo-wt -b slice/x");
    mkdirSync(join(base, "repo-wt/docs/slices/017-x"), { recursive: true });
    writeFileSync(join(base, "repo-wt/docs/slices/017-x/brief.md"), BODY);
    expect(guard(agent("Tier: A\nRead docs/slices/017-x/brief.md", "Agent", base)).code).toBe(0);
    expect(guard(agent("Tier: A\nRead repo-wt/docs/slices/017-x/brief.md", "Agent", base)).code).toBe(0);
    const r = guard(agent("Tier: A\nRead docs/slices/nope/brief.md", "Agent", base));
    expect(r.code).toBe(2);
    expect(r.err).toContain("brief not found at ");
    expect(r.err).toContain(`${base}/docs/slices/nope/brief.md`);
    expect(r.err).toContain("repo-wt/docs/slices/nope/brief.md");
  });
  test("a cwd with no repository below resolves against cwd only", () => {
    const r = guard(agent("Tier: A\nRead docs/slices/017-x/brief.md", "Agent", tmp("dg-flat-")));
    expect(r.code).toBe(2);
    expect(r.err).toContain("brief not found at ");
  });
  test("refuses when the brief exists only outside cwd", () => expect(guard(agent(ok, "Agent", tmp("dg-empty-"))).code).toBe(2));
  test("refuses a non-string prompt", () => expect(guard(agent(["Tier: A"])).code).toBe(2));
  test("refuses a missing cwd", () => expect(guard({ tool_name: "Agent", tool_input: { prompt: ok } }).code).toBe(2));
  test("fails closed on garbage", () => expect(guard("xx").code).toBe(2));
});

// Unfilled briefs (spec "When a brief is still the template"): a folder starting "_", or the template's own title line
// (first "# " line holding <id> or <slug>) or Intake Goal line (holding the Goal placeholder) still in place.
const TEMPLATE = readFileSync(join(import.meta.dir, "../../templates/docs/slices/_template/brief.md"), "utf8");
const GOAL = "<two or three sentences>";
const scaffold001 = TEMPLATE.replaceAll("<id>", "001").replaceAll("<slug>", "first-slice");
const filled = scaffold001.replace(GOAL, "Add a length converter. · Confirmed by the owner: 2026-11-24, yes");
const brief = (root: string, rel: string, text: string) => {
  mkdirSync(join(root, rel, ".."), { recursive: true });
  writeFileSync(join(root, rel), text);
};
describe("dispatch-guard: unfilled brief", () => {
  const d = tmp("dg-unf-");
  brief(d, "docs/slices/_template/brief.md", filled); // filled, so only the "_" folder rule refuses them
  brief(d, "docs/slices/_migration/brief.md", filled);
  brief(d, "docs/slices/001-x/brief.md", TEMPLATE);
  brief(d, "docs/slices/002-x/brief.md", scaffold001);
  brief(d, "docs/slices/003-x/brief.md", filled);
  brief(d, "docs/slices/004-x/brief.md", `${filled}\n## Quoted from the template\n# <id> · <slug> — brief\n## Intake\nGoal, restated: \`${GOAL}\`\n`);
  brief(d, "docs/slices/005-x/brief.md", "# 039 · rules-page — brief\nStatus: BUILD. Tier: A.\n\n## Intake (orchestrator)\nThe goal is stated above.\n");
  const g = (p: string) => guard(agent(`Role: planner\nTier: A\nRead ${p}`, "Agent", d));
  for (const [name, p] of [["the _template folder", "docs/slices/_template/brief.md"], ["the _migration folder", "docs/slices/_migration/brief.md"],
    ["a copy of the real template", "docs/slices/001-x/brief.md"], ["the scaffold's 001 form (title filled, Goal not)", "docs/slices/002-x/brief.md"]])
    test(`unfilled brief: refuses ${name}, naming the template`, () => {
      const r = g(p);
      expect(r.code).toBe(2);
      expect(r.err).toContain("BLOCKED [dispatch-guard]");
      expect(r.err).toContain("template");
      expect(r.err).toContain(p);
    });
  // Empty: nothing beyond the header (a comment line, the title, the Status line). Title: the template's exact line.
  brief(d, "docs/slices/006-x/brief.md", "");
  brief(d, "docs/slices/007-x/brief.md", "<!-- layer: knowledge · status: living -->\n# 007 · x — brief\nStatus: INTAKE\n\n");
  brief(d, "docs/slices/008-x/brief.md", filled.replace("# 001 · first-slice — brief", "# <id> · <slug> — brief"));
  brief(d, "docs/slices/009-x/brief.md", filled.replace("# 001 · first-slice — brief", "# 009 · fix the <slug> parser — brief"));
  brief(d, "docs/slices/010-x/brief.md", filled.replace(/^Goal, restated: .*$/m, `Goal, restated: replace \`${GOAL}\` in the template with a real goal.`));
  for (const [name, p] of [["an empty file", "docs/slices/006-x/brief.md"], ["a brief with only its header", "docs/slices/007-x/brief.md"],
    ["the template's exact title with a filled Goal", "docs/slices/008-x/brief.md"]])
    test(`unfilled brief: refuses ${name}`, () => {
      const r = g(p);
      expect(r.code).toBe(2);
      expect(r.err).toContain(p);
    });
  test("unfilled brief: a title that only mentions a placeholder passes", () => expect(g("docs/slices/009-x/brief.md").code).toBe(0));
  test("unfilled brief: a Goal line that only mentions the placeholder passes", () => expect(g("docs/slices/010-x/brief.md").code).toBe(0));
  test("unfilled brief: a filled brief passes", () => expect(g("docs/slices/003-x/brief.md").code).toBe(0));
  test("unfilled brief: a filled brief quoting both template lines in a later section passes", () => expect(g("docs/slices/004-x/brief.md").code).toBe(0));
  test("unfilled brief: a brief with no Goal line (the records form) passes", () => expect(g("docs/slices/005-x/brief.md").code).toBe(0));
  test("unfilled brief: the template cited beside a filled brief passes", () =>
    expect(g("docs/slices/_template/brief.md and docs/slices/003-x/brief.md").code).toBe(0));
  test("unfilled brief: the read-only form is unchanged", () =>
    expect(guard({ tool_name: "Agent", cwd: d, tool_input: { prompt: "Brief: none (read-only)\nTier: C\nRole: search" } }).code).toBe(0));
});

// The intake order on the real layout (spec AC-8): the orchestrator's session on main, the brief in a slice worktree.
function layout(prefix: string) {
  const base = tmp(prefix), main = join(base, "main");
  mkdirSync(main);
  sh(main, "git init -q -b main && git commit -q --allow-empty -m x");
  return { base, main };
}
const from = (cwd: string, prompt: string) => guard(agent(prompt, "Agent", cwd));
describe("dispatch-guard: real layout", () => {
  const { base, main } = layout("dg-real-");
  sh(main, "git worktree add -q ../wt-002 -b slice/002-x");
  const rel = "docs/slices/002-x/brief.md";
  test("real layout: before the brief exists, the bookkeeper dispatch is refused as not found", () => {
    const r = from(main, `Role: bookkeeper\nTier: C\nRead ${rel}`);
    expect(r.code).toBe(2);
    expect(r.err).toContain("brief not found");
  });
  test("real layout: the brief committed only in the slice worktree passes for the bookkeeper and the planner", () => {
    brief(join(base, "wt-002"), rel, filled);
    sh(join(base, "wt-002"), "git add docs && git commit -q -m brief");
    expect(from(main, `Role: bookkeeper\nTier: C\nRead ${rel}`).code).toBe(0);
    expect(from(main, `Role: planner\nTier: A\nRead ${rel}`).code).toBe(0);
  });
  const outside = tmp("dg-real-out-");
  brief(outside, "docs/slices/x/brief.md", filled);
  brief(join(base, "stray"), "docs/slices/x/brief.md", filled);
  mkdirSync(join(base, "wt-002/docs/slices"), { recursive: true });
  symlinkSync(join(outside, "docs/slices/x"), join(base, "wt-002/docs/slices/link"));
  for (const [name, p] of [["an absolute path outside every root", join(outside, "docs/slices/x/brief.md")],
    ["a '..' path that leaves the worktrees", "docs/slices/../../../stray/docs/slices/x/brief.md"],
    ["a symlink in the slice worktree that points out of it", "docs/slices/link/brief.md"]])
    test(`real layout: refuses ${name}`, () => {
      const r = from(main, `Tier: A\nRead ${p}`);
      expect(r.code).toBe(2);
      expect(r.err).toContain("BLOCKED [dispatch-guard]");
    });
  test("real layout: a session in a subfolder resolves against the slice worktree, not against its own checkout's top", () => {
    const l = layout("dg-sub-");
    mkdirSync(join(l.main, "app"));
    sh(l.main, "git worktree add -q ../wt-008 -b slice/008-x");
    brief(l.main, "docs/slices/007-top/brief.md", filled); // only at the main checkout's top, after the worktree was cut
    brief(join(l.base, "wt-008"), "docs/slices/008-x/brief.md", filled);
    const sub = join(l.main, "app");
    expect(from(sub, "Tier: A\nRead docs/slices/008-x/brief.md").code).toBe(0);
    const r = from(sub, "Tier: A\nRead docs/slices/007-top/brief.md");
    expect(r.code).toBe(2);
    expect(r.err).toContain("brief not found");
  });
  test("real layout: slice 001 unfilled on main and filled in its worktree passes by the relative path", () => {
    const l = layout("dg-001-");
    brief(l.main, "docs/slices/001-first-slice/brief.md", scaffold001);
    sh(l.main, "git add docs && git commit -q -m scaffold && git worktree add -q ../wt-001 -b slice/001-first-slice");
    brief(join(l.base, "wt-001"), "docs/slices/001-first-slice/brief.md", filled);
    expect(from(l.main, "Role: planner\nTier: A\nRead docs/slices/001-first-slice/brief.md").code).toBe(0);
  });
  test("real layout: slice 001 unfilled everywhere is refused naming the template", () => {
    const l = layout("dg-001u-");
    brief(l.main, "docs/slices/001-first-slice/brief.md", scaffold001);
    sh(l.main, "git add docs && git commit -q -m scaffold && git worktree add -q ../wt-001 -b slice/001-first-slice");
    const r = from(l.main, "Role: planner\nTier: A\nRead docs/slices/001-first-slice/brief.md");
    expect(r.code).toBe(2);
    expect(r.err).toContain("template");
  });
});
