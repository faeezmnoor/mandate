// The project settings the scaffold writes (HARNESS.md §10, "A project's settings"; docs/permissions.md): the rules of
// templates/.claude/settings.json with the project's default branch filled into the push rules that name it, and, for
// a settings file the project already has, the template rules that file lacks. Nothing here writes a file.
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

export const SETTINGS = ".claude/settings.json";
export type Lists = { deny: string[]; ask: string[] };

/** The push rules that name the default branch, as the template writes them with `main`. */
export const BRANCH_RULES = ["Bash(git push * main)", "Bash(git push * main *)", "Bash(git push *:main)", "Bash(git push *:main *)", "Bash(git push *refs/heads/main*)"];

/** A branch name the scaffold writes into the rules: letters, digits, `.`, `_`, `/` and `-`, starting with a letter or a
 *  digit. Any other name (a quote, a `$`, a space) falls back to `main` (defaultBranch). */
export const PLAIN_BRANCH = /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/;

/** The settings file, built from the parsed template: `main` replaced by `branch` in the five push rules that name it,
 *  and nowhere else. Throws for a branch outside PLAIN_BRANCH; nothing is pasted into JSON text. */
export function withBranch(text: string, branch: string): string {
  if (!PLAIN_BRANCH.test(branch)) throw new Error(`not a plain branch name: ${JSON.stringify(branch)}`);
  const j = JSON.parse(text);
  j.permissions.ask = j.permissions.ask.map((r: string) => (BRANCH_RULES.includes(r) ? r.split("main").join(branch) : r));
  return JSON.stringify(j, null, 2) + "\n";
}

/** The deny and ask lists of a settings text; null when it is not JSON or holds no permissions object. */
export function lists(text: string): Lists | null {
  let j: unknown;
  try { j = JSON.parse(text); } catch { return null; }
  const p = (j as { permissions?: Record<string, unknown> } | null)?.permissions;
  if (!p || typeof p !== "object") return { deny: [], ask: [] };
  const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return { deny: arr(p.deny), ask: arr(p.ask) };
}

/** Each template rule an existing settings file lacks, as `lacks deny: <rule>` or `lacks ask: <rule>`. A template ask
 *  rule the file denies counts as present (a deny is stricter); a template deny rule must be in the file's deny list.
 *  null when the file is not JSON. */
export function lacking(existing: string, template: string): string[] | null {
  const have = lists(existing), want = lists(template)!;
  if (!have) return null;
  return [
    ...want.deny.filter((r) => !have.deny.includes(r)).map((r) => `lacks deny: ${r}`),
    ...want.ask.filter((r) => !have.ask.includes(r) && !have.deny.includes(r)).map((r) => `lacks ask: ${r}`),
  ];
}

/** The project's default branch: the remote's default (`origin/HEAD`), else git's `init.defaultBranch`, else `main`;
 *  `main` too when the name found is not plain (PLAIN_BRANCH), with the reason in `from`. */
export function defaultBranch(dir: string): { name: string; from: string } {
  const run = (...a: string[]) => {
    try {
      const r = Bun.spawnSync(["git", "-C", dir, ...a], { stderr: "ignore" });
      return r.exitCode === 0 ? r.stdout.toString().trim() : "";
    } catch { return ""; }
  };
  // Only the target's own repository counts: a folder inside another repository does not take that one's remote.
  const top = run("rev-parse", "--show-toplevel"), own = top !== "" && realpathSync(top) === realpathSync(dir);
  const remote = own ? run("symbolic-ref", "--short", "refs/remotes/origin/HEAD").replace(/^origin\//, "") : "";
  const init = remote ? "" : run("config", "init.defaultBranch");
  const [name, from] = remote ? [remote, "the remote's default branch, origin/HEAD"] : init ? [init, "git config init.defaultBranch"] : ["", ""];
  if (!name) return { name: "main", from: "no remote default and no init.defaultBranch" };
  if (!PLAIN_BRANCH.test(name)) return { name: "main", from: `${from} is ${JSON.stringify(name)}, not a plain branch name (letters, digits, . _ / -), so the rules name main: change it in the five push rules by hand` };
  return { name, from };
}

/** The template's text, read from the plugin. */
export const templateText = (plugin: string) => readFileSync(join(plugin, "templates", SETTINGS), "utf8");
