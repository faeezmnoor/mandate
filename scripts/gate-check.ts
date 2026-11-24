#!/usr/bin/env bun
// gate-check: re-run every CHECK in a slice's gates.md at the current commit, compare to EXPECT,
// and stamp EVIDENCE as `<short commit> <ISO time> exit=<code>`. Only this script writes EVIDENCE.
// Usage: bun scripts/gate-check.ts docs/slices/<id>-<slug>/gates.md [--target <repo>]
// With --target every CHECK runs in <repo> (which must be clean) and the stamp names that repository's commit
// and ends ` target=<folder name>`; the ledger stays in the repository it lives in (and must be committed there).
// <repo> must be a repository's top level, and the ledger must name it in a `Target: <path>` line before the table,
// relative to the root of the ledger's repository (the Stop hook checks a target= stamp in that repository).
//
// Exit codes (distinct, so a CHECK expecting "exit 1" can never be satisfied by a crash of this script):
//   0  every gate met and stamped
//   1  at least one gate unmet (exit or output differs from EXPECT, or EXPECT not understood or too weak)
//   2  hand-edited EVIDENCE found; nothing run, nothing stamped
//   3  at least one CHECK failed to run (command not found, exit 126/127, timeout); not stamped
//   4  the ledger is not committed, or the tree has other uncommitted or untracked changes; nothing stamped
//   5  gate-check cannot run (usage, unreadable ledger, no EVIDENCE header, no gate rows, no git, or a
//      malformed EXPECT such as an empty `output contains ""`)
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve } from "node:path";

// It runs CHECKs with Bun's process API; under another runtime it stops here (exit 5) rather than exit 0 unstamped.
if (typeof Bun === "undefined") {
  console.error("gate-check: needs Bun (and git and bash); run it as `bun <path>/gate-check.mjs <ledger>` (see .mandate/RULES.md, section 7)");
  process.exit(5);
}

export const STAMP = /^[0-9a-f]{7,40} \d{4}-\d{2}-\d{2}T[^ ]+ exit=\d+(?: target=[A-Za-z0-9._-]+)?$/;
const CHECK_TIMEOUT_MS = Number(process.env.GATE_CHECK_TIMEOUT_MS) || 120_000;
export const EXIT = { met: 0, unmet: 1, handEdit: 2, notRun: 3, dirty: 4, cannotRun: 5 } as const;

type Row = { index: number; cells: string[]; id: string; check: string; expect: string; evidence: string };
type Ledger = { lines: string[]; rows: Row[]; col: { id: number; check: number; expect: number; evidence: number } };
class CannotRun extends Error {}

// Split a table line into trimmed cells on unescaped pipes; `\|` stays inside its cell (kept escaped).
export function splitCells(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  const t = line.trim();
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "\\" && t[i + 1] === "|") { cur += "\\|"; i++; }
    else if (t[i] === "|") { cells.push(cur.trim()); cur = ""; }
    else cur += t[i];
  }
  cells.push(cur.trim());
  return cells.slice(1, t.endsWith("|") ? -1 : undefined); // drop the empty cells outside the outer pipes
}

// Columns are located by header name, so an extra column (Notes) never receives the stamp.
export function parseLedger(text: string): Ledger {
  const lines = text.split("\n");
  const rows: Row[] = [];
  let col: Ledger["col"] | null = null;
  lines.forEach((line, index) => {
    if (!line.trimStart().startsWith("|")) return;
    const cells = splitCells(line);
    if (!col) {
      const at = (name: string) => cells.findIndex((c) => c.toUpperCase() === name);
      if (at("EVIDENCE") >= 0) col = { id: at("GATE"), check: at("CHECK"), expect: at("EXPECT"), evidence: at("EVIDENCE") };
      return;
    }
    if (cells.length === 0 || cells[0] === "" || /^:?-+:?$/.test(cells[0])) return;
    const c = col as Ledger["col"];
    while (cells.length <= Math.max(c.id, c.check, c.expect, c.evidence)) cells.push("");
    rows.push({ index, cells, id: cells[c.id], check: cells[c.check], expect: cells[c.expect], evidence: cells[c.evidence] });
  });
  if (!col) throw new CannotRun("no header row with an EVIDENCE column");
  const c = col as Ledger["col"];
  if (c.id < 0 || c.check < 0 || c.expect < 0) throw new CannotRun("header must name Gate, CHECK, EXPECT and EVIDENCE");
  if (rows.length === 0) throw new CannotRun("no gate rows");
  return { lines, rows, col: c };
}

const unescape = (s: string) => s.replace(/\\\|/g, "|");
const stripTicks = (s: string) => { const m = s.match(/^`([\s\S]*)`$/); return m ? m[1] : s; };

// Raw stdout (untrimmed: porcelain lines start with a status column that may be a space).
function git(cwd: string, ...args: string[]): string {
  const r = Bun.spawnSync(["git", ...args], { cwd });
  if (r.exitCode !== 0) throw new CannotRun(`git ${args.join(" ")} failed: ${r.stderr.toString().trim()}`);
  return r.stdout.toString();
}

// EXPECT grammar: comma-separated clauses, each `exit N`, `0 failed`, `zero failed` or
// `output contains "TEXT"` (TEXT non-blank; `\|` in the cell is a literal pipe). `exit N` is required. A failed clause needs a "0 fail" line in the output
// and no "N fail" line with N > 0. A non-zero `exit N` also needs an `output contains` clause, since a
// crash or a missing script exits non-zero too. Any other clause is not understood, so it is unmet.
export function judge(expect: string, code: number, output: string): string | null {
  let exit: number | null = null, contains = false;
  for (const [, raw] of expect.matchAll(/\s*((?:output contains "[^"]*")|[^,]+)\s*(?:,|$)/g)) {
    const clause = raw.trim();
    const m = clause.match(/^exit (\d+)$/);
    const text = clause.match(/^output contains "([^"]*)"$/);
    if (m) exit = Number(m[1]);
    else if (text) {
      if (text[1].trim() === "") return `EXPECT 'output contains' needs a non-empty text`;
      contains = true;
      if (!output.includes(text[1])) return `output does not contain "${text[1]}"`;
    } else if (/^(0|zero) failed$/i.test(clause)) {
      if (/(^|\D)[1-9]\d* fail/i.test(output)) return "output reports failures but EXPECT says 0 failed";
      if (!/(^|\D)0 fail/i.test(output)) return "EXPECT says 0 failed but the output has no '0 fail' line";
    } else return `EXPECT clause not understood: "${clause}"`;
  }
  if (exit === null) return `EXPECT has no 'exit N' clause: "${expect}"`;
  if (exit !== 0 && !contains) return `EXPECT 'exit ${exit}' needs an 'output contains "..."' clause (a crash also exits non-zero)`;
  if (code !== exit) return `exit ${code}, expected ${exit}`;
  return null;
}

// The first word that is not a VAR=value assignment; null when there is none.
export function firstCommand(cmd: string): string | null {
  for (const w of cmd.trim().replace(/^[({!\s]+/, "").split(/\s+/)) if (w && !/^[A-Za-z_]\w*=/.test(w)) return w;
  return null;
}

// Did the CHECK run? A command that does not resolve, exit 126/127, or a signal/timeout is "not run".
function notRun(cmd: string, root: string, code: number | null): string | null {
  const first = firstCommand(cmd);
  if (!first) return "CHECK is empty";
  const r = Bun.spawnSync(["bash", "-c", 'command -v -- "$1" >/dev/null', "_", first], { cwd: root });
  if (r.exitCode !== 0) return `command '${first}' not found`;
  if (code === null) return "killed by a signal or timed out";
  if (code === 126 || code === 127) return `exit ${code} (command not executable or not found)`;
  return null;
}

function setEvidence(ledger: Ledger, row: Row, evidence: string): void {
  const cells = [...row.cells];
  cells[ledger.col.evidence] = evidence;
  ledger.lines[row.index] = `| ${cells.join(" | ")} |`.replace(/\|  \|/g, "| |");
}

function main(): number {
  const args = process.argv.slice(2);
  const t = args.indexOf("--target");
  const targetArg = t >= 0 ? args.splice(t, 2)[1] : undefined;
  if (t >= 0 && !targetArg) throw new CannotRun("--target needs a repository path");
  const arg = args[0];
  if (!arg) throw new CannotRun("usage: bun scripts/gate-check.ts <path/to/gates.md> [--target <repo>]");
  const path = resolve(arg);
  let text: string;
  try { text = readFileSync(path, "utf8"); } catch { throw new CannotRun(`cannot read ${path}`); }
  const ledger = parseLedger(text);
  const blank = ledger.rows.filter((r) => /output contains "\s*"/.test(r.expect));
  if (blank.length) throw new CannotRun(`malformed EXPECT in ${blank.map((r) => r.id).join(", ")}: 'output contains' needs a non-empty text`);

  // 1. A non-empty EVIDENCE column without a commit stamp is a hand edit. Refuse before running anything.
  const handEdits = ledger.rows.filter((r) => r.evidence !== "" && !STAMP.test(r.evidence));
  if (handEdits.length) {
    for (const r of handEdits) console.error(`gate-check: ${r.id} EVIDENCE has no commit stamp (hand edit): "${r.evidence}"`);
    return EXIT.handEdit;
  }

  // 2. A stamp certifies a commit, so the tree must equal that commit (this ledger excepted), and the
  //    ledger itself must be in a commit. With --target the checked repository is the target: its whole
  //    tree must be clean, and its commit and folder name go into the stamp.
  const ledgerRoot = git(dirname(path), "rev-parse", "--show-toplevel").trim();
  const self = relative(realpathSync(ledgerRoot), realpathSync(path)); // tmp dirs may be symlinked (macOS /var)
  if (Bun.spawnSync(["git", "cat-file", "-e", `HEAD:${self}`], { cwd: ledgerRoot }).exitCode !== 0) {
    console.error(`gate-check: refusing to stamp; ${self} is not committed (untracked or only staged)`);
    return EXIT.dirty;
  }
  let root = ledgerRoot, suffix = "", exempt: string | null = self;
  if (targetArg) {
    const tdir = resolve(targetArg);
    if (!existsSync(tdir) || !statSync(tdir).isDirectory()) throw new CannotRun(`--target is not a directory: ${tdir}`);
    root = git(tdir, "rev-parse", "--show-toplevel").trim();
    if (realpathSync(root) !== realpathSync(tdir)) throw new CannotRun(`--target must be the top level of a repository: ${tdir}`);
    // The ledger declares its target once, so the Stop hook can check a target= stamp there.
    const decl = ledger.lines.slice(0, ledger.rows[0].index).find((l) => /^Target:/.test(l))?.replace(/^Target:\s*/, "").trim();
    if (!decl) throw new CannotRun(`--target needs a "Target: <path relative to ${basename(ledgerRoot)}'s root>" line before the table`);
    if (isAbsolute(decl)) throw new CannotRun(`the ledger's Target: ${decl} must be relative to the root of the ledger's repository (${basename(ledgerRoot)}), as the Stop hook reads it`);
    const declared = resolve(ledgerRoot, decl);
    if (!existsSync(declared) || realpathSync(declared) !== realpathSync(tdir)) throw new CannotRun(`the ledger's Target: ${decl} is not the --target directory`);
    suffix = ` target=${basename(realpathSync(root))}`;
    if (realpathSync(root) !== realpathSync(ledgerRoot)) exempt = null;
    if (!/^[A-Za-z0-9._-]+$/.test(suffix.slice(8))) throw new CannotRun(`target folder name "${basename(root)}" has characters a stamp cannot hold`);
  }
  const dirty = git(root, "status", "--porcelain").split("\n").filter((l) => l && l.slice(3) !== exempt);
  if (dirty.length) {
    console.error(`gate-check: refusing to stamp; uncommitted changes${targetArg ? " in the target" : ""}:\n${dirty.join("\n")}`);
    return EXIT.dirty;
  }
  const commit = git(root, "rev-parse", "--short", "HEAD").trim();

  // 3. Re-run every CHECK at the current commit.
  let unmet = 0, unrun = 0;
  for (const r of ledger.rows) {
    const cmd = unescape(stripTicks(r.check));
    const p = Bun.spawnSync(["bash", "-c", cmd], { cwd: root, timeout: CHECK_TIMEOUT_MS, stdin: "ignore" });
    const code = p.signalCode ? null : p.exitCode;
    const output = p.stdout.toString() + p.stderr.toString();
    const skipped = notRun(cmd, root, code);
    const problem = skipped ? `CHECK failed to run (${skipped}); not stamped` : judge(unescape(r.expect), code as number, output);
    if (problem) {
      if (skipped) unrun++; else unmet++;
      setEvidence(ledger, r, ""); // stale evidence would be a lie
      console.error(`gate-check: ${r.id} UNMET: ${problem}`);
    } else {
      setEvidence(ledger, r, `${commit} ${new Date().toISOString()} exit=${code}${suffix}`);
      console.log(`gate-check: ${r.id} met`);
    }
  }
  writeFileSync(path, ledger.lines.join("\n"));
  console.log(`gate-check: ${ledger.rows.length - unmet - unrun}/${ledger.rows.length} met at ${commit}`);
  return unrun ? EXIT.notRun : unmet ? EXIT.unmet : EXIT.met;
}

if (import.meta.main) {
  let code: number;
  try { code = main(); }
  catch (e) {
    console.error(`gate-check: cannot run: ${e instanceof Error ? e.message : String(e)}`);
    code = EXIT.cannotRun;
  }
  process.exit(code);
}
