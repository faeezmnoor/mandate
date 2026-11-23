// dispatch-guard.sh (PreToolUse Agent|Task): the prompt cites an existing docs/slices/<id>-<slug>/brief.md
// whose realpath is under cwd or a worktree of its repository, and carries a "Tier: A|B|C" marker.
import { describe, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run, sh, tmp } from "./testkit";

const cwd = tmp("dg-");
for (const p of ["docs/slices/002-x", "xdocs/slices/x", "other/x", "docs/slices/x"]) {
  mkdirSync(join(cwd, p), { recursive: true });
  writeFileSync(join(cwd, p, "brief.md"), "# brief\n");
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
  writeFileSync(join(outside, "docs/slices/x/brief.md"), "# brief\n");
  writeFileSync(join(outside, "brief.md"), "# brief\n");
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
    writeFileSync(join(base, "wt/docs/slices/x/brief.md"), "# brief\n");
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
    writeFileSync(join(base, "repo-wt/docs/slices/017-x/brief.md"), "# brief\n");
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
