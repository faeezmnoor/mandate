// block-dangerous-git.sh: every refused form, including the review's bypasses (F1, F8), and the
// look-alikes that must pass (commit messages, heredoc bodies, plain data).
import { describe, expect, test } from "bun:test";
import { bash, run } from "./testkit";

const refused = [
  // the brief's list
  "git push --force", "git push -f origin main", "git push origin +main", "git push --force-with-lease",
  "git push --force-with-lease=main:abc", "git push -uf origin x",
  "git reset --hard HEAD~1", "git reset HEAD~1 --hard",
  "rm -rf /tmp/x", "rm -fr x", "rm -r -f x", "rm --recursive --force x", "rm -Rf x", "rm x -rf",
  "git add -A", "git add --all", "git add .", "git add -A .", "git add -- .", "cd x && git add .",
  "git checkout -- src/a.ts", "git checkout HEAD -- a.ts", "git checkout .",
  // Global options, quoted flags, quote spans, continuations, paths, wrappers
  "git -C /x push --force", "git -c k=v reset --hard", "git --git-dir=/x/.git --work-tree=/x reset --hard",
  "git --no-pager -C /x add -A",
  `git push "--force"`, "git push '-f'", `git reset "--hard"`, `git add "-A"`, `rm "-rf" x`,
  `echo "it's" ; git push --force ; echo 'ok'`,
  "git push \\\n --force", "git reset \\\n--hard",
  "/bin/rm -rf x", "/usr/bin/git push -f", "\\git push -f", "git push $'--force'",
  `bash -c "git add -A"`, "sh -c 'git reset --hard'", `zsh -lc "git push -f"`, `eval "git reset --hard"`,
  "echo x | xargs rm -rf", "find . -name x | xargs -I {} rm -rf {}", "env FOO=1 git push --force",
  "sudo rm -rf /x", "sudo -u bob git push -f", "command git push -f", "time git reset --hard",
  "nohup git push -f &", "GIT_DIR=x git push -f", "timeout 5 git push -f", "exec git reset --hard",
  "echo $(git reset --hard)", `echo "$(git push -f)"`, "echo `git add -A`", 'echo "`git add .`"',
  "if true; then git push -f; fi", "(git push -f)", "{ git push -f; }", "git status && git push -f",
  "false || git reset --hard", "git status | git push -f", "git status\ngit push -f",
  "bash <<EOF\ngit push -f\nEOF", "bash <<< 'git reset --hard'", "# don't\ngit push -f",
  "git -c alias.p='push --force' p", "find . -exec rm -rf {} \;",
  // F8 and the fix-round list
  "git restore .", "git restore --source HEAD~1 a.ts", "git restore --source=HEAD a.ts",
  "git clean -f", "git clean -fd", "git clean -fdx", "git clean -d", "git clean --force",
  "git branch -D x", "git branch -d -f x", "git branch --delete --force x",
  "git stash drop", "git stash clear", "git push --mirror", "git push --delete origin main",
  "git push origin :main", "git push -d origin main", "git\tpush\t-f", "x=$(git reset --hard)", "cat <(git push -f)",
  // A prefix of a refused long option is that option (git reset --h hard-resets)
  "git reset --har", "git reset --h", "git reset --ha=x", "git add --al", "git push --force-w o HEAD:main", "git push --del o main", "git push --mirr o",
  "git clean --forc", "git branch --del --forc x", "rm --rec --forc x", "git push --force-if o", "git push --pru o",
  "git restore --sou=HEAD a.ts", "git push --force-with-lea=main:abc o",
  // Further destructive commands
  "git checkout -f", "git checkout --force main", "git checkout --forc main", "git switch --discard-changes main",
  "git switch --disc main", "git switch -f main", "git worktree remove --force ../wt", "git worktree remove -f ../wt",
  "git update-ref -d refs/heads/x", "git update-ref --no-deref -d refs/heads/x", "find . -delete", "find . -name x -delete",
  // --prune, and a refused flag after a mid-word #
  "git push --prune", "git push origin main#x -f",
  // Git global options that take a value are skipped with their value
  "git --attr-source HEAD reset --hard", "git --attr-source=HEAD reset --hard", "git --git-dir x push -f",
  "git --work-tree x add -A", "git --namespace x push --force", "git --super-prefix x/ reset --hard",
  "git --config-env k=ENV reset --hard", "git --list-cmds=main reset --hard", "git --list-cmds main reset --hard",
  "git -C . --attr-source HEAD -c x=y reset --hard",
  // Wrappers that run their arguments as a command are unwrapped, options and values skipped
  "caffeinate git reset --hard", "caffeinate -i git push --force", "caffeinate -t 60 git push -f",
  "caffeinate -it 60 git push -f", "caffeinate -w 123 git reset --hard",
  "script -q /dev/null git reset --hard", "script /dev/null git push -f", "script -a -t 0 out.log git push -f",
  "script -c 'git reset --hard' out.log", "script -qc 'git push -f' /dev/null", "script --command 'git push -f' x",
  "script --comm='git add -A' x", "script -T t.log -q /dev/null git push -f",
  "watch git reset --hard", "watch -n 5 git push -f", "watch -n5 git push -f", "watch 'git reset --hard'",
  "watch -x git push -f", "watch --interval 2 git push -f", `watch -d -n 1 "git status; git push -f"`,
  "watch -x sh -c 'git push -f'",
  "stdbuf -oL git push -f", "stdbuf -o L git push -f", "stdbuf --output L git reset --hard", "stdbuf -i0 -e L git add -A",
  "nice git push -f", "nice -n 10 git reset --hard", "nice -n10 git push -f", "nice -10 git push -f",
  "nice --adjustment 5 git push -f", "nice --adj=5 git push -f",
  "ionice git push -f", "ionice -c 3 git push -f", "ionice -c3 -n 7 git reset --hard", "ionice --class 2 git push -f",
  "ionice -tc 3 git push -f",
  "timeout -s KILL 5 git push -f", "timeout --signal KILL 5 git reset --hard", "timeout --signal=KILL 5 git push -f",
  "timeout -k 1 5 git push -f", "timeout --kill-after 1 5 git push -f", "timeout --preserve-status 5 git push -f",
  "doas git reset --hard", "doas -u root git push -f", "doas -n git push -f", "doas -a style git push -f",
  "setsid git push -f", "setsid -f git reset --hard", "setsid -cw rm -rf x",
  "chronic git push -f", "chronic -ev git reset --hard", "unbuffer git push -f", "unbuffer -p git reset --hard",
  "nice -n 10 timeout 5 caffeinate -i git push -f", "sudo nice -n 5 stdbuf -oL git reset --hard",
  "caffeinate -i bash -c 'git push -f'", "timeout 5 xargs rm -rf",
];

const allowed = [
  "git status", "git add src/a.ts docs/x.md", "git push origin slice/x", "git push -u origin slice/x",
  "rm file.txt", "rm -f x", "rm -r x", "git checkout -b slice/y", "git checkout main",
  "git commit -m 'no add -A here'", `git commit -m "fix: refuse git push --force and rm -rf"`,
  "git commit -F - <<'EOF'\nblock git reset --hard and git add -A\nEOF",
  `git commit -m "$(cat <<'EOF'\nDon't allow git push --force; it's bad (really)\nEOF\n)"`,
  `echo "git push --force" > notes.txt`, `grep -n "rm -rf" file`, "git log --format='%h %s'",
  "git restore --staged a.ts", "git branch -d x", "git clean -n", "git stash pop", "git stash list",
  "git reset --soft HEAD~1", "git -C /x status", "printf '%s' 'a|b' | jq .", "git diff 2>&1 | head",
  "command -v git", "bash scripts/x.sh", `bash -c "git status"`, "",
  "git push --progress origin slice/x", "git push -- origin slice/x", "git checkout -b x", "git switch main",
  "git worktree remove ../wt", "git update-ref refs/heads/x HEAD", "find . -name '*.md'",
  "git commit -m 'git push --forc'", "echo '#'; git status",
  "git --attr-source HEAD status", "git --namespace x log", "git --git-dir x push origin slice/x",
  // The same wrappers around innocent commands
  "timeout 30 bun test", "nice -n 10 npm run build", "caffeinate -i bun run dev",
  "watch -n 5 git status", "script -q /dev/null bun test", "stdbuf -oL bun test", "timeout --signal KILL 30 bun test",
  "ionice -c 3 npm ci", "doas -u root git status", "setsid -f bun run dev", "chronic bun test", "unbuffer bun test",
  "caffeinate -t 60 git push origin slice/x", "script -c 'bun test' /dev/null", "watch 'git log -1'",
];

describe("block-dangerous-git", () => {
  for (const c of refused) test(`refuses: ${JSON.stringify(c)}`, () => {
    const r = run("block-dangerous-git.sh", bash(c));
    expect(r.code).toBe(2);
    expect(r.err).toContain("BLOCKED [block-dangerous-git]");
    expect(r.err.trim().split("\n")).toHaveLength(1);
  });
  for (const c of allowed) test(`allows: ${JSON.stringify(c)}`, () => {
    const r = run("block-dangerous-git.sh", bash(c));
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
  });
});
