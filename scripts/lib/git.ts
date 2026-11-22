import { Project } from "./common";

/** Git facts for a project root that is itself a repository (a `.git` dir or worktree file at the root). A folder nested in another repository is not read through the parent. */
export function git(p: Project) {
  if (!p.exists(".git")) return null;
  const run = (...a: string[]) => { const r = Bun.spawnSync(["git", "-C", p.root, ...a]); return r.exitCode === 0 ? r.stdout.toString().trim() : null; };
  return {
    commitExists: (h: string) => run("cat-file", "-e", `${h}^{commit}`) !== null,
    /** Commits on the default branch since `h`: origin/main, backup/main, or the target of the remote HEAD symref; HEAD when no remote default exists. */
    behind: (h: string) => {
      const heads = (run("for-each-ref", "--format=%(symref)", "refs/remotes/*/HEAD") ?? "").split("\n").filter(Boolean);
      const def = ["refs/remotes/origin/main", "refs/remotes/backup/main", ...heads].find((r) => run("rev-parse", "--verify", "-q", `${r}^{commit}`) !== null);
      const n = run("rev-list", "--count", `${h}..${def ?? "HEAD"}`);
      return n === null ? null : Number(n);
    },
    headDate: () => run("log", "-1", "--format=%cs"),
    headMessage: () => run("log", "-1", "--format=%s"),
  };
}
