// What the scaffold prints for a file its generators write (review round 2 of slice 041, N1): an existing file a
// generator replaces is `updated`, never `kept`; one a generator writes new is `created`; one left byte for byte is
// `kept`. The generated code map at Full, the generated schema page with a database, and docs/README.md's generated
// blocks. Every test writes only under a temporary folder; no git repository is made (the generators walk the folder).
// Review round 3: an updated file is counted apart from created, a target that held files before the run is never judged a
// template defect, and a folder or a named pipe at a generated file's path neither crashes nor hangs the scaffold (each
// such run has a deadline; a late run is stopped by its own pid, held from the spawn, never by a name or path match).
import { afterAll, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "scaffold.ts");
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "scaffold-updated-")); dirs.push(d); return d; };
const started: ReturnType<typeof Bun.spawn>[] = [];
afterAll(() => {
  for (const p of started) if (p.exitCode === null) p.kill("SIGKILL");
  dirs.forEach((d) => rmSync(d, { recursive: true, force: true }));
});
const scaffold = (dir: string, profile: string, db = "no") => {
  const r = Bun.spawnSync(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", "no", "--db", db, "--visibility", "private", "--stack", "Bun"]);
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
const line = (out: string, verb: string, rel: string) => new RegExp(`^${verb} +${rel.replaceAll(".", "\\.")}( |$)`, "m").test(out);
const write = (d: string, rel: string, text: string) => { mkdirSync(join(d, rel, ".."), { recursive: true }); writeFileSync(join(d, rel), text); };
const MINE = "# Code map\n\nWritten by hand.\n";
const MAP = "docs/architecture/code-map.md", SCHEMA = "docs/architecture/schema.md";

test("Full: a hand-written code map the generator replaces is printed updated, never kept", () => {
  const d = tmp();
  write(d, "src/index.ts", "export const a = 1;\n");
  write(d, MAP, MINE);
  const r = scaffold(d, "full");
  expect(readFileSync(join(d, MAP), "utf8")).not.toBe(MINE);
  expect(line(r.out, "updated", MAP), r.out).toBe(true);
  expect(line(r.out, "kept", MAP), r.out).toBe(false);
});

test("with a database: an existing schema page the generator replaces is printed updated, never kept", () => {
  const d = tmp();
  write(d, "supabase/migrations/0001_init.sql", "create table items (id bigint primary key);\n");
  write(d, SCHEMA, "# Schema\n\nWritten by hand.\n");
  const r = scaffold(d, "standard", "yes");
  expect(readFileSync(join(d, SCHEMA), "utf8")).toContain("items");
  expect(line(r.out, "updated", SCHEMA), r.out).toBe(true);
  expect(line(r.out, "kept", SCHEMA), r.out).toBe(false);
});

test("Full: a code map the generator writes where none existed is printed created, never kept", () => {
  const d = tmp();
  write(d, "src/index.ts", "export const a = 1;\n");
  const r = scaffold(d, "full");
  expect(line(r.out, "created", MAP), r.out).toBe(true);
  expect(line(r.out, "kept", MAP), r.out).toBe(false);
});

test("an existing docs/README.md whose generated blocks are rewritten is printed updated, never kept", () => {
  const d = tmp();
  scaffold(d, "standard");
  const file = join(d, "docs/README.md");
  writeFileSync(file, readFileSync(file, "utf8").replace(/(<!-- gen-decision-index -->\n)/, "$1| stale | row |\n"));
  const before = readFileSync(file, "utf8");
  const r = scaffold(d, "standard");
  expect(readFileSync(file, "utf8")).not.toBe(before);
  expect(line(r.out, "updated", "docs/README.md"), r.out).toBe(true);
  expect(line(r.out, "kept", "docs/README.md"), r.out).toBe(false);
});

test("a second run that leaves the generated files byte for byte prints kept for each, and 0 created", () => {
  const d = tmp();
  write(d, "src/index.ts", "export const a = 1;\n");
  write(d, "supabase/migrations/0001_init.sql", "create table items (id bigint primary key);\n");
  scaffold(d, "full", "yes");
  const before = [MAP, SCHEMA, "docs/README.md"].map((f) => readFileSync(join(d, f), "utf8"));
  const r = scaffold(d, "full", "yes");
  expect([MAP, SCHEMA, "docs/README.md"].map((f) => readFileSync(join(d, f), "utf8"))).toEqual(before);
  for (const f of [MAP, SCHEMA, "docs/README.md"]) expect(line(r.out, "kept", f), r.out).toBe(true);
  expect(r.out).not.toMatch(/^(updated|created) /m);
  expect(r.out).toMatch(/\b0 created, \d+ kept/);
});

test("a code map changed in content but not in length is printed updated: the comparison is by bytes, not length", () => {
  const d = tmp();
  write(d, "src/index.ts", "export const a = 1;\n");
  scaffold(d, "full");
  const file = join(d, MAP), gen = readFileSync(file, "utf8");
  const same = gen.replace("# Code map", "# Code mXp");
  expect(same).not.toBe(gen);
  expect(same.length).toBe(gen.length);
  writeFileSync(file, same);
  const r = scaffold(d, "full");
  expect(readFileSync(file, "utf8")).toBe(gen);
  expect(line(r.out, "updated", MAP), r.out).toBe(true);
  expect(line(r.out, "kept", MAP), r.out).toBe(false);
});

test("an existing file a generator rewrites is counted updated, not created: the summary's counts match the printed lines", () => {
  const d = tmp();
  write(d, "src/index.ts", "export const a = 1;\n");
  write(d, MAP, MINE);
  const r = scaffold(d, "full");
  const lines = (verb: string) => (r.out.match(new RegExp(`^${verb} `, "gm")) ?? []).length;
  const m = r.out.match(/^(\d+) created, (\d+) kept, (\d+) updated\./m);
  expect(m, r.out).not.toBeNull();
  expect(Number(m![1])).toBe(lines("created"));
  expect(Number(m![3])).toBe(lines("updated"));
  expect(Number(m![3])).toBe(1);
});

test("a folder that holds code and is not a git repository exits 0, with no template-defect message", () => {
  for (const map of [false, true]) {
    const d = tmp();
    write(d, "src/index.ts", "export const a = 1;\n");
    if (map) write(d, MAP, MINE);
    const r = scaffold(d, "full");
    expect(r.out).not.toContain("template defect");
    expect(r.code, r.out).toBe(0);
  }
});

test("a template defect still exits 1: the lint FAILs on an empty target", () => {
  const plugin = tmp();
  for (const f of ["scripts", "templates", "dist", "VERSION"]) cpSync(join(import.meta.dir, "..", f), join(plugin, f), { recursive: true });
  const agents = join(plugin, "templates/AGENTS.md");
  writeFileSync(agents, readFileSync(agents, "utf8").replace(/^<!-- mandate: .*\n/m, "")); // the header line the lint reads
  const d = join(tmp(), "empty");
  const r = Bun.spawnSync(["bun", join(plugin, "scripts/scaffold.ts"), d, "--profile", "standard", "--name", "x", "--ui", "no", "--db", "no", "--visibility", "private"]);
  expect(r.stderr.toString()).toContain("template defect");
  expect(r.exitCode).toBe(1);
});

const DEADLINE = 30_000;
async function scaffoldTimed(dir: string, profile: string, db: string) {
  const p = Bun.spawn(["bun", script, dir, "--profile", profile, "--name", "demo-app", "--ui", "no", "--db", db, "--visibility", "private", "--stack", "Bun"], { stdout: "pipe", stderr: "pipe" });
  started.push(p);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<"late">((r) => { timer = setTimeout(() => r("late"), DEADLINE); });
  const how = await Promise.race([p.exited.then(() => "ended" as const), late]);
  clearTimeout(timer);
  if (how === "late") p.kill("SIGKILL");
  const out = how === "ended" ? (await new Response(p.stdout).text()) + (await new Response(p.stderr).text()) : "";
  return { how, code: p.exitCode, out };
}
const odd: [string, string, string, string][] = [
  ["a folder", "docs/README.md", "standard", "no"], ["a folder", SCHEMA, "standard", "yes"], ["a folder", MAP, "full", "no"],
  ["a named pipe", SCHEMA, "standard", "yes"], ["a named pipe", MAP, "full", "no"],
];
for (const [what, rel, profile, db] of odd) {
  test(`${what} at ${rel} (${profile}, db ${db}) is reported kept or refused: no crash, no hang`, async () => {
    const d = tmp();
    if (what === "a folder") mkdirSync(join(d, rel), { recursive: true });
    else { mkdirSync(join(d, rel, ".."), { recursive: true }); expect(Bun.spawnSync(["mkfifo", join(d, rel)]).exitCode).toBe(0); }
    const r = await scaffoldTimed(d, profile, db);
    expect(r.how).toBe("ended");
    expect(r.out).not.toMatch(/scaffold\.ts:\d+/); // the scaffold's own crash; a generator's error it relays is as before
    expect(r.out).toMatch(/^\d+ created, \d+ kept/m);
    expect(r.code, r.out).toBe(0);
    expect(r.out).toMatch(new RegExp(`^(kept|refused) +${rel.replaceAll(".", "\\.")}( |$)`, "m"));
    expect(r.out).not.toMatch(new RegExp(`^(updated|created) +${rel.replaceAll(".", "\\.")}( |$)`, "m"));
  }, DEADLINE + 10_000);
}
