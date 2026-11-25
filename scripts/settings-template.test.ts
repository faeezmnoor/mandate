// The settings template, templates/.claude/settings.json (HARNESS.md §10, "A project's settings"; docs/permissions.md).
// Two lists and nothing else: `deny`, what no agent does in any project, and `ask`, the release actions the owner
// approves at a prompt after the challenger's PROCEED. Each rule has one command that it matches and no other rule
// does, so removing any one rule fails a case here; the everyday commands match none. The matching below models Claude
// Code's documented Bash rule matching (permissions page, "Wildcard patterns"): a `*` stands for any text, spaces
// included, the rule matches the whole command, and a trailing ` *` that is the rule's only wildcard also matches the
// bare command. An `Edit(/path)` rule in project settings matches that path from the session's folder.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BRANCH_RULES, PLAIN_BRANCH, lacking, lists, withBranch } from "./lib/settings";

const text = readFileSync(join(import.meta.dir, "../templates/.claude/settings.json"), "utf8");
const json = JSON.parse(text);
const esc = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

/** Does `rule` match the tool call? A call is a Bash command, or `Edit:<path from the session's folder>`. */
function matches(rule: string, call: string): boolean {
  const m = rule.match(/^(Bash|Edit)\((.*)\)$/s);
  if (!m) throw new Error(`not a Bash or Edit rule: ${rule}`);
  if (m[1] === "Edit") return call === `Edit:${m[2]}`;
  if (call.startsWith("Edit:")) return false;
  const pat = m[2];
  if (new RegExp(`^${pat.split("*").map(esc).join(".*")}$`, "s").test(call)) return true;
  return pat.endsWith(" *") && pat.indexOf("*") === pat.length - 1 && call === pat.slice(0, -2);
}

// One command per rule, matched by that rule alone.
const POSITIVE: Record<string, string> = {
  "Bash(git push *--force*)": "git push --force-with-lease origin slice/001-x",
  "Bash(git push -f*)": "git push -f origin slice/001-x",
  "Bash(git push * -f*)": "git push origin -f slice/001-x",
  "Bash(git push -uf*)": "git push -uf origin slice/001-x",
  "Bash(git push * -uf*)": "git push origin -uf slice/001-x",
  "Bash(git push *+*)": "git push origin +slice/001-x",
  "Bash(git push *--m*)": "git push --mirr backup",
  "Bash(git *--no-veri*)": "git commit --no-veri -m wip",
  "Bash(git commit -n*)": "git commit -n -m wip",
  "Bash(gh pr merge *--admin*)": "gh pr merge 5 --admin --squash",
  "Bash(gh repo delete *)": "gh repo delete o/r --yes",
  "Bash(gh repo edit *--visibility*)": "gh repo edit o/r --visibility public",
  "Bash(gh repo create *--public*)": "gh repo create o/r --public",
  "Bash(gh repo new *--public*)": "gh repo new o/r --public --clone",
  "Edit(/.claude/settings.json)": "Edit:/.claude/settings.json",
  "Edit(/.claude/settings.local.json)": "Edit:/.claude/settings.local.json",
  "Bash(git push * main)": "git push origin main",
  "Bash(git push * main *)": "git push origin main --verbose",
  "Bash(git push *:main)": "git push origin HEAD:main",
  "Bash(git push *:main *)": "git push origin HEAD:main --verbose",
  "Bash(git push *refs/heads/main*)": "git push origin HEAD:refs/heads/main",
  "Bash(git push *--al*)": "git push --all origin",
  "Bash(git push *--b*)": "git push --branches origin",
  "Bash(git push *--ta*)": "git push origin --tag",
  "Bash(git push *--fol*)": "git push --follow-tags origin slice/001-x",
  "Bash(git push *refs/tags/*)": "git push origin refs/tags/v1.0",
  "Bash(npm pu*)": "npm publish",
  "Bash(npm * publish)": "npm -w pkg publish",
  "Bash(npm * publish *)": "npm -w pkg publish --access public",
  "Bash(pnpm publish *)": "pnpm publish --access public",
  "Bash(pnpm * publish)": "pnpm -r publish",
  "Bash(pnpm * publish *)": "pnpm --filter x publish --no-git-checks",
  "Bash(yarn publish *)": "yarn publish",
  "Bash(yarn * publish)": "yarn npm publish",
  "Bash(yarn * publish *)": "yarn workspace x npm publish --access public",
  "Bash(bun publish *)": "bun publish",
  "Bash(deno publish *)": "deno publish",
  "Bash(cargo publish *)": "cargo publish",
  "Bash(uv publish *)": "uv publish",
  "Bash(poetry publish *)": "poetry publish --build",
  "Bash(twine upload *)": "twine upload dist/x.whl",
  "Bash(gem push *)": "gem push x-1.0.gem",
  "Bash(gh release create *)": "gh release create v1.0 --notes x",
  "Bash(gh release new *)": "gh release new v1.0 --notes x",
  "Bash(gh release edit *)": "gh release edit v1.0 --draft=false",
  "Bash(gh release upload *)": "gh release upload v1.0 dist/x.tgz --clobber",
  "Bash(gh release delete *)": "gh release delete v1.0 --yes",
  "Bash(gh release delete-asset *)": "gh release delete-asset v1.0 x.tgz",
  "Bash(gh api *-X*POST*)": "gh api -X POST repos/o/r/issues",
  "Bash(gh api *-X*PUT*)": "gh api -X PUT repos/o/r/pulls/5/merge",
  "Bash(gh api *-X*PATCH*)": "gh api repos/o/r -X PATCH -f visibility=public",
  "Bash(gh api *-X*DELETE*)": "gh api -XDELETE repos/o/r",
  "Bash(gh api *--method*POST*)": "gh api --method POST repos/o/r/issues",
  "Bash(gh api *--method*PUT*)": "gh api --method=PUT repos/o/r/pulls/5/merge",
  "Bash(gh api *--method*PATCH*)": "gh api --method PATCH repos/o/r",
  "Bash(gh api *--method*DELETE*)": "gh api --method DELETE repos/o/r",
};
// Everyday commands, the two cases the orchestrator ruled on (a GraphQL read; a commit message holding " -n"), and, from
// fix round 1, one ordinary command beside each new rule (single-hyphen names, a script named like publish, release reads);
// from fix round 2, a private repository by gh's alias and the npm commands an agent runs that start like publish.
const NEGATIVE = ["git push origin slice/001-x", "git push -u origin slice/001-fix-foo", "git push origin close/001-x",
  "git push origin main-fix", "gh pr merge 5 --squash", "gh pr view 5", "gh api repos/o/r/pulls/5", "gh release view v1",
  'git commit -m "add search"', "npm test", "bun test", "npm run build",
  "gh api graphql -f query='{ viewer { login } }'", 'git commit -m "fix the -n flag"',
  "git push -u origin feature-x", "git push --dry-run origin slice/001-mirror-all-branches-tags", "git commit -am wip",
  "npm run publish-docs", "pnpm --filter publish-utils build", "gh release download v1.0", "gh release list",
  "gh repo new o/r --private", "npm prune", "npm pack --dry-run", "npm ping", "npm prefix"];
// The spellings found in review rounds 1 and 2, each now matched (rule, command): gh's built-in aliases `repo new` and
// `release new`, and npm's shortened commands (npm runs any unambiguous prefix; only publish starts with `pu`). Every
// other spelling is a named gap on docs/permissions.md.
const FOUND: [string, string][] = [["Bash(git push -uf*)", "git push -uf origin x"], ["Bash(git *--no-veri*)", "git commit --no-verify -m wip"],
  ["Bash(git push *--m*)", "git push --mirror backup"], ["Bash(git push *--al*)", "git push --all"], ["Bash(git push *--ta*)", "git push origin --tags"],
  ["Bash(pnpm * publish)", "pnpm -r publish"], ["Bash(pnpm * publish *)", "pnpm --filter x publish --access public"], ["Bash(npm * publish *)", "npm -w pkg publish --tag next"],
  ["Bash(yarn * publish)", "yarn workspace x npm publish"], ["Bash(gh release upload *)", "gh release upload v1 x.tgz"], ["Bash(gh release delete *)", "gh release delete v1"],
  ["Bash(gh repo new *--public*)", "gh repo new o/r --public"], ["Bash(gh release new *)", "gh release new v1.0"],
  ["Bash(npm pu*)", "npm pu"], ["Bash(npm pu*)", "npm pub --dry-run"], ["Bash(npm pu*)", "npm publis --access public"]];

describe("the settings template", () => {
  test("parses, with exactly $schema and permissions, and under it exactly deny and ask", () => {
    expect(Object.keys(json).sort()).toEqual(["$schema", "permissions"]);
    expect(json.$schema).toBe("https://json.schemastore.org/claude-code-settings.json");
    expect(Object.keys(json.permissions).sort()).toEqual(["ask", "deny"]);
  });
  test("deny holds the 16 rules of what no agent does, ask the 40 release and API-write rules, in that order", () => {
    const keys = Object.keys(POSITIVE);
    expect(json.permissions.deny).toEqual(keys.slice(0, 16));
    expect(json.permissions.ask).toEqual(keys.slice(16));
    expect(new Set([...json.permissions.deny, ...json.permissions.ask]).size).toBe(56);
  });
  const all: string[] = [...json.permissions.deny, ...json.permissions.ask];
  test("every rule has its own command, which no other rule matches", () => {
    expect(all.filter((r) => !(r in POSITIVE))).toEqual([]);
    for (const [rule, call] of Object.entries(POSITIVE)) {
      expect(all.filter((r) => matches(r, call)), call).toEqual(all.includes(rule) ? [rule] : []);
      expect(all.includes(rule), rule).toBe(true);
    }
  });
  test("the everyday commands, a GraphQL read and a commit message holding -n match no rule", () => {
    expect(NEGATIVE).toHaveLength(26);
    for (const call of NEGATIVE) expect(all.filter((r) => matches(r, call)), call).toEqual([]);
  });
  test("each spelling review rounds 1 and 2 found is matched, by the rule named", () => {
    for (const [rule, call] of FOUND) expect(all.filter((r) => matches(r, call)), call).toEqual([rule]);
  });
  test("the matching model: a trailing ' *' alone also matches the bare command, a '*' spans spaces", () => {
    expect(matches("Bash(npm publish *)", "npm publish")).toBe(true);
    expect(matches("Bash(npm publish *)", "npm publishx")).toBe(false);
    expect(matches("Bash(git push * main)", "git push --force-with-lease origin main")).toBe(true);
    expect(matches("Bash(git push *:main *)", "git push origin HEAD:main")).toBe(false);
  });
});

describe("filling the default branch and reading an existing file", () => {
  test("the five push rules that name main take the branch, and nothing else changes", () => {
    const t = withBranch(text, "trunk");
    const got = lists(t)!;
    expect(BRANCH_RULES.every((r) => json.permissions.ask.includes(r))).toBe(true);
    expect(got.ask.filter((r) => r.includes("trunk"))).toEqual(BRANCH_RULES.map((r) => r.replace("main", "trunk")));
    expect(got.ask.filter((r) => /\bmain\b/.test(r))).toEqual([]);
    expect(t.replaceAll("trunk", "main")).toBe(text);
  });
  test("the file is built from the parsed template: a branch outside the plain set is refused, never pasted in", () => {
    for (const ok of ["trunk", "release/v2", "dev_2.x-rc", "A.b/c-1_d"]) {
      expect(PLAIN_BRANCH.test(ok), ok).toBe(true);
      expect(JSON.parse(withBranch(text, ok)).permissions.ask).toContain(`Bash(git push * ${ok} *)`);
    }
    for (const bad of ['a"b', "x$&y", "x$`y", "x$'y", "a b", "a\\b", "", "-x", "a*b", "a:b"]) {
      expect(PLAIN_BRANCH.test(bad), bad).toBe(false);
      expect(() => withBranch(text, bad), bad).toThrow();
    }
  });
  test("an existing file lacks the rules it does not hold; a deny counts for an ask rule; not JSON gives null", () => {
    const have = JSON.stringify({ permissions: { allow: ["Bash(npm test)"], deny: ["Bash(git push *--force*)", "Bash(npm pu*)"] } });
    const out = lacking(have, text)!;
    expect(out).toHaveLength(56 - 2);
    expect(out).toContain("lacks deny: Bash(git push -f*)");
    expect(out).toContain("lacks ask: Bash(git push * main)");
    expect(out.filter((l) => l.endsWith(" Bash(npm pu*)") || l.endsWith(" Bash(git push *--force*)"))).toEqual([]);
    expect(lacking(text, text)).toEqual([]);
    expect(lacking("{ not json", text)).toBeNull();
  });
});
