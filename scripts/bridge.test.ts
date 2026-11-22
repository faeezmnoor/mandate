// The declaration line names `mandate`; the roster finds an installed mandate plugin; the H9 deny-list option.
import { test, expect } from "bun:test";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assemble, repoVersion } from "./assemble";
import { fixtures, makeRun, fails } from "./lib/fixture-suite";

const script = join(import.meta.dir, "standard-check.ts");
const run = makeRun(script);
const tmpd = (p: string) => mkdtempSync(join(tmpdir(), p));
const setLine = (dir: string, line: string) => {
  const f = join(dir, "docs/README.md");
  writeFileSync(f, readFileSync(f, "utf8").replace(/^Standard:.*$/m, line));
};

test("only a `mandate` declaration line is read: S5 fires a major apart, any other standard name is S6", () => {
  const dir = tmpd("br-");
  try {
    assemble(dir, { tier: "standard" });
    const v = repoVersion();
    setLine(dir, `Standard: mandate ${v} · Tier: standard · UI: no · DB: no`);
    expect(fails(run(dir, {})).map((x) => x.rule)).not.toContain("S6");
    setLine(dir, `Standard: mandate ${Number(v.split(".")[0]) + 1}.0.0 · Tier: standard · UI: no · DB: no`); // a major apart: S5 must fire
    expect(fails(run(dir, {})).map((x) => x.rule)).toContain("S5");
    setLine(dir, `Standard: unknown-name ${v} · Tier: standard · UI: no · DB: no`);
    expect(fails(run(dir, {})).map((x) => x.rule)).toContain("S6");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("gen-roster finds an installed plugin folder named mandate*", () => {
  const home = tmpd("br-home-");
  const d = tmpd("br-proj-");
  try {
    const fx = join(fixtures, "gen-roster");
    cpSync(join(fx, "project"), d, { recursive: true });
    mkdirSync(join(home, ".claude/plugins/cache/mandate-1/agents"), { recursive: true });
    cpSync(join(fx, "plugin/agents"), join(home, ".claude/plugins/cache/mandate-1/agents"), { recursive: true });
    const { MANDATE_PLUGIN: _m, ...env } = process.env;
    const p = Bun.spawnSync(["bun", "run", join(import.meta.dir, "gen-roster.ts"), d], { env: { ...env, HOME: home } });
    expect(p.exitCode).toBe(0);
    expect(readFileSync(join(d, "docs/README.md"), "utf8")).toBe(readFileSync(join(fx, "expected-README.md"), "utf8"));
  } finally { rmSync(home, { recursive: true, force: true }); rmSync(d, { recursive: true, force: true }); }
});

// H9: --deny-list <file>
const denyList = join(fixtures, "H9.deny-list.txt");
function denyCase(readme: string, list: string) {
  const dir = tmpd("br-dl-");
  const lf = join(tmpd("br-dlf-"), "list.txt");
  cpSync(join(fixtures, "pass-minimal"), dir, { recursive: true });
  writeFileSync(join(dir, "README.md"), readFileSync(join(dir, "README.md"), "utf8") + readme);
  writeFileSync(lf, list);
  return { dir, lf };
}
test("H9: reports file and line, never the term; names the deny-list line; ignores comments and blanks; case-insensitive whole word", () => {
  const { dir, lf } = denyCase("\nGlobexCorp built it.\nglobexcorporation is a different word.\n", "# a comment\n\nacmecorp\nglobexcorp\n");
  try {
    const r = Bun.spawnSync(["bun", "run", script, dir, "--deny-list", lf], { env: { ...process.env, ...{ STANDARD_VERSION_FILE: join(fixtures, "VERSION") } } });
    const out = r.stdout.toString();
    const h9 = out.split("\n").filter((l) => l.includes("| H9 |"));
    expect(r.exitCode).toBe(1);
    expect(h9.length).toBe(1);
    expect(h9[0]).toContain("| README.md |");
    expect(h9[0]).toContain("line 4 of the deny-list");
    expect(out.toLowerCase()).not.toContain("globexcorp");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("H9: without the option nothing changes (the same tree passes), and a missing list file exits 2", () => {
  const { dir } = denyCase("\nGlobexCorp built it.\n", "globexcorp\n");
  try {
    expect(fails(run(dir)).filter((x) => x.rule === "H9")).toEqual([]);
    const r = Bun.spawnSync(["bun", "run", script, dir, "--deny-list", join(dir, "no-such-list.txt")]);
    expect(r.exitCode).toBe(2);
    expect(r.stderr.toString()).toContain("--deny-list");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("H9: the committed sample list is not scanned as a tracked file of a fixture and the passing twin stays clean", () => {
  const r = Bun.spawnSync(["bun", "run", script, join(fixtures, "pass-H9"), "--deny-list", denyList], { env: { ...process.env, STANDARD_VERSION_FILE: join(fixtures, "VERSION") } });
  expect(r.exitCode).toBe(0);
});
test("H9 scans every tracked text file, this repository's scripts/fixtures/ included", () => {
  const r = Bun.spawnSync(["bun", "run", script, join(import.meta.dir, ".."), "--deny-list", denyList]);
  const h9 = r.stdout.toString().split("\n").filter((l) => l.includes("| H9 |"));
  expect(h9.some((l) => l.startsWith("| scripts/fixtures/H9/README.md |"))).toBe(true);
  expect(h9.some((l) => l.startsWith("| scripts/fixtures/H9.deny-list.txt |"))).toBe(true);
  const d = tmpd("br-git-");
  try {
    cpSync(join(fixtures, "pass-minimal"), d, { recursive: true });
    mkdirSync(join(d, "scripts/fixtures/x"), { recursive: true });
    writeFileSync(join(d, "scripts/fixtures/x/notes.txt"), "made by GlobexCorp\n");
    Bun.spawnSync(["/bin/bash", "-c", "git init -q -b main && git add . && git -c user.name=t -c user.email=t@t commit -q -m x"], { cwd: d });
    const out = Bun.spawnSync(["bun", "run", script, d, "--deny-list", denyList], { env: { ...process.env, STANDARD_VERSION_FILE: join(fixtures, "VERSION") } }).stdout.toString();
    expect(out).toContain("| scripts/fixtures/x/notes.txt | 1 | H9 |");
  } finally { rmSync(d, { recursive: true, force: true }); }
});
test("H9 decides binary by content (a NUL byte in the first 8,000 bytes), not by extension", () => {
  const { dir, lf } = denyCase("", "globexcorp\n");
  try {
    writeFileSync(join(dir, "store.db"), Buffer.concat([Buffer.from("globexcorp"), Buffer.from([0]), Buffer.from(" globexcorp\n")]));
    writeFileSync(join(dir, "picture.png"), "globexcorp, text under a binary-looking name\n");
    const out = Bun.spawnSync(["bun", "run", script, dir, "--deny-list", lf], { env: { ...process.env, STANDARD_VERSION_FILE: join(fixtures, "VERSION") } }).stdout.toString();
    const files = out.split("\n").filter((l) => l.includes("| H9 |")).map((l) => l.split("|")[1].trim());
    expect(files).toEqual(["picture.png"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("an unreadable deny-list file exits 2 with one line and no stack trace", () => {
  const { dir, lf } = denyCase("", "globexcorp\n");
  try {
    chmodSync(lf, 0o000);
    const r = Bun.spawnSync(["bun", "run", script, dir, "--deny-list", lf]);
    expect(r.exitCode).toBe(2);
    const err = r.stderr.toString().trim();
    expect(err.split("\n")).toHaveLength(1);
    expect(err).toContain("--deny-list");
  } finally { chmodSync(lf, 0o644); rmSync(dir, { recursive: true, force: true }); }
});
test("a public repository declaring `Standard: mandate X` keeps the public-only FAILs (H6)", () => {
  const d = tmpd("br-h6-");
  try {
    cpSync(join(fixtures, "H6"), d, { recursive: true });
    setLine(d, readFileSync(join(d, "docs/README.md"), "utf8").match(/^Standard:.*$/m)![0]);
    expect(readFileSync(join(d, "docs/README.md"), "utf8")).toContain("Standard: mandate ");
    expect(fails(run(d)).filter((x) => x.rule === "H6").length).toBeGreaterThan(0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// Which files H1 to H8 and H9 read: text extensions, NUL bytes, unreadable entries.
const hits = (out: string, rule: string) => out.split("\n").filter((l) => l.includes(`| ${rule} |`)).map((l) => l.split("|")[1].trim()).sort();
const lintOut = (dir: string, extra: string[] = []) =>
  Bun.spawnSync(["bun", "run", script, dir, ...extra], { env: { ...process.env, STANDARD_VERSION_FILE: join(fixtures, "VERSION") } }).stdout.toString();
const commitAll = (d: string) => Bun.spawnSync(["/bin/bash", "-c", "git init -q -b main && git add . && git -c user.name=t -c user.email=t@t commit -q -m x"], { cwd: d });
test("a NUL byte does not hide a Markdown file from H4 and H8 (walked or tracked), as on main", () => {
  const leak = "Write to jane@example.org or call +1555010012.\n";
  for (const tracked of [false, true]) {
    const d = tmpd("br-nul-");
    try {
      cpSync(join(fixtures, "pass-minimal"), d, { recursive: true });
      mkdirSync(join(d, "notes"));
      writeFileSync(join(d, "notes/leak.md"), Buffer.concat([Buffer.from(leak), Buffer.from([0]), Buffer.from("\n")]));
      writeFileSync(join(d, "notes/plain.md"), leak);
      if (tracked) commitAll(d);
      const out = lintOut(d);
      expect(hits(out, "H4")).toEqual(["notes/leak.md", "notes/plain.md"]);
      expect(hits(out, "H8")).toEqual(["notes/leak.md", "notes/plain.md"]);
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
});
test("H9 scans a text-extension file with a NUL byte and skips a non-text-extension file with one", () => {
  const { dir, lf } = denyCase("", "globexcorp\n");
  try {
    const nul = Buffer.concat([Buffer.from("globexcorp"), Buffer.from([0]), Buffer.from("\n")]);
    writeFileSync(join(dir, "notes.md"), nul);
    writeFileSync(join(dir, "config.json"), nul);
    writeFileSync(join(dir, "store.db"), nul);
    for (const tracked of [false, true]) {
      if (tracked) commitAll(dir);
      expect(hits(lintOut(dir, ["--deny-list", lf]), "H9")).toEqual(["config.json", "notes.md"]);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test("the text-detection helper calls a missing or unreadable file not text, and H9 skips such a tracked file", async () => {
  const { textual } = await import("./lib/mdfiles");
  const { Project } = await import("./lib/common");
  const { dir, lf } = denyCase("", "globexcorp\n");
  try {
    writeFileSync(join(dir, "locked.bin"), "globexcorp\n");
    writeFileSync(join(dir, "gone.txt"), "globexcorp\n");
    commitAll(dir);
    rmSync(join(dir, "gone.txt"));
    chmodSync(join(dir, "locked.bin"), 0o000);
    const p = new Project(dir);
    expect(textual(p, "locked.bin")).toBe(false);
    expect(textual(p, "gone.txt")).toBe(false);
    expect(textual(p, "README.md")).toBe(true);
    const r = Bun.spawnSync(["bun", "run", script, dir, "--deny-list", lf], { env: { ...process.env, STANDARD_VERSION_FILE: join(fixtures, "VERSION") } });
    expect(r.stderr.toString()).not.toContain("EACCES");
    expect(hits(r.stdout.toString(), "H9")).toEqual([]);
  } finally { chmodSync(join(dir, "locked.bin"), 0o644); rmSync(dir, { recursive: true, force: true }); }
});
