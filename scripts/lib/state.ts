import { Project, readDeclaration } from "./common";
import { git } from "./git";

const VERIFIED = /^verified:\s*(\d{4}-\d\d-\d\d) at ([0-9a-f]{7,40}) by (\S.*?)\s*(?:<!--.*)?$/;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** State group, HARNESS.md §6 and §11: ST1 verified line parses, ST2 commit exists and is within 20 commits (the scaffold's line warns before and on the first commit), ST3 within 14 days of HEAD,
 *  ST4 no owner items in STATE.md above Minimal and their count equal to the queue's rows (a WARN), ST5 owner-queue rows linked and not struck through, ST6 inbox empty on a CLOSE commit,
 *  ST7 the harness-audit line (HARNESS.md §11 "Harness audit"). */
export function state(p: Project) {
  const g = git(p);
  if (p.exists("STATE.md")) {
    const lines = p.read("STATE.md").split("\n");
    const at = lines.findIndex((l) => /^verified:/.test(l));
    const m = at >= 0 ? lines[at].match(VERIFIED) : null;
    if (!m) p.add("STATE.md", at + 1 || 1, "ST1", "FAIL", "verified line must read `verified: YYYY-MM-DD at <7-40 hex commit> by <evidence>`");
    else if (g) {
      const behind = g.commitExists(m[2]) ? g.behind(m[2]) : null;
      if (behind === null && scaffoldLine(m) && noCommit(p)) p.add("STATE.md", at + 1, "ST2", "WARN", "the scaffold's verified line, nothing committed yet: after the first commit put its short hash in place of 0000000 and commit; from the second commit ST2 fails");
      else if (behind === null && scaffoldLine(m) && firstCommit(p)) p.add("STATE.md", at + 1, "ST2", "WARN", "the scaffold's verified line, on the first commit: put this commit's short hash in place of 0000000 and commit; from the second commit ST2 fails");
      else if (behind === null) p.add("STATE.md", at + 1, "ST2", "FAIL", `commit ${m[2]} is not in this repository`);
      else if (behind > 20) p.add("STATE.md", at + 1, "ST2", "FAIL", `verified commit is ${behind} commits behind the default branch (limit 20)`);
      const head = g.headDate();
      if (head && days(m[1], head) > 14) p.add("STATE.md", at + 1, "ST3", "FAIL", `verified ${m[1]} is ${days(m[1], head)} days behind HEAD (${head}); limit 14`);
    }
    const profile = readDeclaration(p).profile;
    if (profile === "standard" || profile === "full") {
      const sec = section(lines, "owner items");
      const own = sec.filter((l) => !/OWNER-QUEUE\.md/.test(l.text));
      if (own.length) p.add("STATE.md", own[0].line, "ST4", "FAIL", `owner items above Minimal live in docs/OWNER-QUEUE.md; STATE.md keeps only a pointer (found ${own.length} other line(s))`);
      // The count: the first line naming the queue, a list item or plain text; a template's placeholder line (it starts
      // with `<`) is never read.
      const ptr = sec.find((l) => !l.text.replace(/^\s*[-*]\s+/, "").trimStart().startsWith("<") && /docs\/OWNER-QUEUE\.md/.test(l.text));
      if (ptr && p.exists("docs/OWNER-QUEUE.md")) ownerCount(p, ptr);
    }
  }
  audit(p, g?.headDate() ?? new Date().toISOString().slice(0, 10));
  if (p.exists("docs/OWNER-QUEUE.md")) queue(p);
  if (g && p.exists("docs/inbox.md") && /^CLOSE/.test(g.headMessage() ?? "")) {
    const l = p.read("docs/inbox.md").split("\n").findIndex((x) => /^\s*([-*+]|\d+[.)])\s/.test(x));
    if (l >= 0) p.add("docs/inbox.md", l + 1, "ST6", "FAIL", "inbox must be empty on a CLOSE commit; drain it into a slice, lesson, decision, owner item or archive line");
  }
}

/** The verified line the scaffold writes (scripts/scaffold.ts): commit 0000000, "by scaffold, nothing committed yet". */
const scaffoldLine = (m: RegExpMatchArray) => /^0{7}$/.test(m[2]) && /^scaffold, nothing committed yet\b/.test(m[3]);
/** Nothing committed yet: HEAD does not resolve (after `git init`, or in a cloned empty repository). */
const noCommit = (p: Project) => Bun.spawnSync(["git", "-C", p.root, "rev-parse", "--verify", "-q", "HEAD"], { stderr: "ignore" }).exitCode !== 0;
/** HEAD exists and has no parent, in a repository that is not a shallow clone (where every HEAD looks parentless). */
function firstCommit(p: Project) {
  const ok = (...a: string[]) => Bun.spawnSync(["git", "-C", p.root, ...a], { stderr: "ignore" });
  const firstCommit = ok("rev-parse", "--verify", "-q", "HEAD").exitCode === 0 && ok("rev-parse", "--verify", "-q", "HEAD^").exitCode !== 0;
  return firstCommit && ok("rev-parse", "--is-shallow-repository").stdout.toString().trim() === "false";
}

const AUDIT = /(?<![\w-])audit:\s*last\s+(\d{4}-\d\d-\d\d)\s*·\s*next\s+(\d{4}-\d\d-\d\d)(?![\w-])/i;
/** ST7: docs/README.md (Minimal: the AGENTS.md header, its first 12 lines) carries `audit: last YYYY-MM-DD · next YYYY-MM-DD`.
 *  Missing at any declared profile, or unparsable, warns; a `next` date before `today` (HEAD's date, else the clock) warns for 30 days, then fails. */
function audit(p: Project, auditAsOf: string) {
  const profile = readDeclaration(p).profile;
  const file = profile === "minimal" || (!profile && !p.exists("docs/README.md")) ? "AGENTS.md" : "docs/README.md";
  const lines = p.read(file).split("\n").slice(0, file === "AGENTS.md" ? 12 : undefined);
  const at = lines.findIndex((l) => /(?<![\w-])audit:\s*last\b/i.test(l));
  const how = "`audit: last YYYY-MM-DD · next YYYY-MM-DD`";
  if (at < 0) {
    if (profile === "standard" || profile === "full") p.add(file, 1, "ST7", "WARN", `no harness-audit line ${how}; the harness audit has no due date`);
    if (profile === "minimal") p.add(file, 1, "ST7", "WARN", `no harness-audit line ${how} in the AGENTS.md header; the harness audit has no due date`);
    return;
  }
  const m = lines[at].match(AUDIT);
  if (!m) { p.add(file, at + 1, "ST7", "WARN", `harness-audit line does not parse; write ${how}`); return; }
  const late = days(m[2], auditAsOf);
  if (late > 30) p.add(file, at + 1, "ST7", "FAIL", `harness audit was due ${m[2]}, ${late} days before ${auditAsOf} (limit 30); run audit-instructions, audit-skills and audit-memory, then set the next date`);
  else if (late > 0) p.add(file, at + 1, "ST7", "WARN", `harness audit was due ${m[2]}, ${late} days before ${auditAsOf}; it fails after 30 days`);
}

/** Non-blank, non-comment lines under a `## <name>` heading, with their 1-based line numbers. */
function section(lines: string[], name: string) {
  const out: { text: string; line: number }[] = [];
  let on = false, comment = false;
  lines.forEach((l, i) => {
    if (/^## /.test(l)) { on = l.slice(3).trim().toLowerCase().startsWith(name); return; }
    if (!on) return;
    if (comment) { comment = !l.includes("-->"); return; }
    if (/^\s*<!--/.test(l)) { comment = !l.includes("-->"); return; }
    if (l.trim()) out.push({ text: l, line: i + 1 });
  });
  return out;
}

/** The rows of an owner-queue table, the header and the separator excluded. */
export function queueRows(text: string): number {
  const rows = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("|"));
  return rows.slice(1).filter((l) => !/^\|[\s|:-]+\|?$/.test(l)).length;
}

/** ST4's count: "`<n>` open" or "none open" on STATE.md's pointer line against the queue's rows (a WARN). */
function ownerCount(p: Project, ptr: { text: string; line: number }) {
  const n = ptr.text.match(/(\d+)`?\s+open\b/)?.[1], said = n !== undefined ? +n : /\bnone open\b/i.test(ptr.text) ? 0 : null;
  const rows = queueRows(p.read("docs/OWNER-QUEUE.md"));
  if (said !== null && said !== rows)
    p.add("STATE.md", ptr.line, "ST4", "WARN", `the Owner items line says ${said} open, but docs/OWNER-QUEUE.md has ${rows} row(s); write the line from the queue after the queue step of CLOSE`);
}

function queue(p: Project) {
  const rows = p.read("docs/OWNER-QUEUE.md").split("\n").map((text, i) => ({ text, line: i + 1 })).filter((r) => r.text.trim().startsWith("|"));
  const cells = (t: string) => t.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const head = rows.find((r) => /decision page/i.test(r.text));
  const col = head ? cells(head.text).findIndex((c) => /^decision page$/i.test(c)) : -1;
  if (!head || col < 0) { p.add("docs/OWNER-QUEUE.md", 1, "ST5", "FAIL", 'table has no "Decision page" column'); return; }
  for (const r of rows) {
    if (r === head || /^\|[\s|:-]+\|?$/.test(r.text.trim())) continue;
    if (r.text.includes("~~")) p.add("docs/OWNER-QUEUE.md", r.line, "ST5", "FAIL", "struck-through row; a ruled item leaves the queue and becomes a decision record");
    if (!/\]\([^)\s]+\)|https?:\/\/\S/.test(cells(r.text)[col] ?? "")) p.add("docs/OWNER-QUEUE.md", r.line, "ST5", "FAIL", "row has no link in the Decision page column");
  }
}
