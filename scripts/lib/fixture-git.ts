// Fixtures that need git history (state rules ST2, ST3, ST6) carry a `fixture.git` file: one line per commit, oldest first, `YYYY-MM-DD [message]`.
// A token `add:<path>` in a line stages that fixture file in the commit (so a commit can touch real files).
// A token `touch:<path>` appends one comment line to that file first (`#` for .py, `//` otherwise) and stages it, so a file can change across commits.
// A token `repeat:<n>` makes n commits from that line. A token `branch:<name>` switches to a new branch before the commit.
// A token `remote:<remote>/<branch>` points refs/remotes/<remote>/<branch> at the commit after it is made (a remote default branch, no network).
// The suite copies such a fixture to a temp folder, builds that history, and replaces `@C<n>` in STATE.md with the short hash of commit n (1-based).
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function withHistory(dir: string): string {
  const spec = join(dir, "fixture.git");
  if (!existsSync(spec)) return dir;
  const tmp = mkdtempSync(join(tmpdir(), "fx-"));
  cpSync(dir, tmp, { recursive: true });
  const sh = (...a: string[]) => Bun.spawnSync(["git", "-C", tmp, ...a], { env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } });
  sh("init", "-q");
  const hashes: string[] = [];
  const commits = readFileSync(spec, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    const rep = l.match(/\brepeat:(\d+)/);
    return rep ? Array.from({ length: +rep[1] }, (_, k) => l.replace(/\s*\brepeat:\d+/, "") + ` r${k + 1}`) : [l];
  });
  commits.forEach((l, i) => {
    const [date, ...words] = l.split(" ");
    const msg = words.filter((w) => !/^(add|touch|branch|remote):/.test(w));
    for (const w of words.filter((w) => w.startsWith("branch:"))) sh("checkout", "-q", "-b", w.slice(7));
    for (const w of words.filter((w) => w.startsWith("touch:"))) appendFileSync(join(tmp, w.slice(6)), `${w.endsWith(".py") ? "#" : "//"} touched ${i + 1}\n`);
    for (const w of words.filter((w) => /^(add|touch):/.test(w))) sh("add", w.replace(/^\w+:/, ""));
    const when = `${date}T12:00:00Z`;
    const r = Bun.spawnSync(["git", "-C", tmp, "-c", "user.name=fx", "-c", "user.email=fx@example.com", "commit", "-q", "--allow-empty", "-m", msg.join(" ") || `c${i + 1}`],
      { env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } });
    if (r.exitCode !== 0) throw new Error(`fixture git commit failed: ${r.stderr}`);
    for (const w of words.filter((w) => w.startsWith("remote:"))) sh("update-ref", `refs/remotes/${w.slice(7)}`, "HEAD");
    hashes.push(sh("rev-parse", "--short=7", "HEAD").stdout.toString().trim());
  });
  for (const rel of ["STATE.md", "docs/architecture/schema.md", "docs/architecture/code-map.md", "docs/feasibility/models.md"]) {
    const f = join(tmp, rel);
    if (existsSync(f)) writeFileSync(f, readFileSync(f, "utf8").replace(/@C(\d+)/g, (_, n) => hashes[+n - 1]));
  }
  return tmp;
}
