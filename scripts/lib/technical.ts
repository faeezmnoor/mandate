import { Project } from "./common";
import { frontmatter } from "./gen-common";
import { decisionRows } from "./decision-index";
import { generated } from "./generated";

const STATUSES = ["proposed", "accepted", "rejected", "deprecated", "superseded"];
const ISO = /^\d{4}-\d\d-\d\d$/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const NAME_PAIR = /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/;
const RUNBOOK_SECTIONS: [string, RegExp][] = [
  ["When to use", /^when to use/i], ["Preconditions", /^preconditions/i], ["Steps", /^steps/i],
  ["Verification", /^verification/i], ["Rollback", /^rollback/i], ["Last run", /^last run/i],
];
export const today = () => process.env.MANDATE_GEN_DATE ?? new Date().toISOString().slice(0, 10);
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Words docs/workflow.md declares under `owner-names: [a, b]`; template placeholders (`<...>`) are not names. */
export function ownerNames(p: Project): string[] {
  const m = p.read("docs/workflow.md").match(/owner-names:\s*\[([^\]]*)\]/i);
  return (m?.[1] ?? "").split(",").map((s) => s.trim()).filter((s) => s && !/[<>]/.test(s));
}
/** Addresses docs/workflow.md declares under `public-emails: [a@x.com, b@y.com]`; placeholders (`<...>`) are not addresses. */
export function publicEmails(p: Project): Set<string> {
  const m = p.read("docs/workflow.md").match(/public-emails:\s*\[([^\]]*)\]/i);
  return new Set((m?.[1] ?? "").split(",").map((s) => s.trim().toLowerCase()).filter((s) => s && !/[<>]/.test(s)));
}
/** Numbers docs/workflow.md declares under `public-phones: [a, b]`, compared with spaces and hyphens removed; placeholders (`<...>`) are not numbers. */
export const phoneKey = (s: string) => s.replace(/[\s-]/g, "");
export function publicPhones(p: Project): Set<string> {
  const m = p.read("docs/workflow.md").match(/public-phones:\s*\[([^\]]*)\]/i);
  return new Set((m?.[1] ?? "").split(",").map((s) => s.trim()).filter((s) => s && !/[<>]/.test(s)).map(phoneKey));
}
export const wordRe = (names: string[]) => new RegExp(`(?<![\\w])(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\w])`, "i");

/** Technical group, HARNESS.md §8 and §11: K1 decision frontmatter, K2 nothing proposed over 30 days, K3 decision index matches the folder,
 *  K4 generated documents carry a header and are not stale, K5 runbooks carry the six sections. */
export function technical(p: Project) {
  const dir = p.walk("docs/decisions").filter((f) => /\/\d+-[^/]*\.md$/.test(f));
  const names = ownerNames(p);
  for (const rel of dir) {
    const text = p.read(rel);
    if (!/^---\n[\s\S]*?\n---(\n|$)/.test(text)) { p.add(rel, 1, "K1", "FAIL", "no YAML frontmatter between `---` lines at the top of the file"); continue; }
    const { fm } = frontmatter(text);
    if (!STATUSES.includes(fm.status)) p.add(rel, 2, "K1", "FAIL", `status must be one of ${STATUSES.join(", ")} (got "${fm.status ?? ""}")`);
    if (!ISO.test(fm.date ?? "") || Number.isNaN(Date.parse(fm.date))) p.add(rel, 2, "K1", "FAIL", `date must be ISO YYYY-MM-DD (got "${fm.date ?? ""}")`);
    const dm = fm["decision-makers"];
    if (!dm) p.add(rel, 2, "K1", "FAIL", "decision-makers missing; use roles, e.g. `the owner (ruled by owner)`");
    else if (EMAIL.test(dm)) p.add(rel, 2, "K1", "FAIL", "decision-makers contains an e-mail address; roles only");
    else if (names.length && wordRe(names).test(dm)) p.add(rel, 2, "K1", "FAIL", "decision-makers contains a declared owner name; roles only");
    else if (NAME_PAIR.test(dm)) p.add(rel, 2, "K1", "WARN", `decision-makers "${dm}" looks like a person's name; roles only`);
    if (fm.status === "proposed" && ISO.test(fm.date ?? "") && days(fm.date, today()) > 30) {
      const age = `proposed since ${fm.date} (${days(fm.date, today())} days)`;
      const wait = fm["waits-on"];
      // A brief waiting on the owner is never failed and never handed to an agent to decide (HARNESS.md §6, "No answer").
      if (wait) {
        if (/^the owner\b/i.test(wait)) p.add(rel, 2, "K2", "WARN", `${age}, waiting on ${wait}` + "; the work it blocks waits for the ruling (`.mandate/RULES.md`, section 4)");
        else p.add(rel, 2, "K2", "WARN", `${age}, waiting on ${wait}; accept, reject or deprecate when it lands`);
      } else p.add(rel, 2, "K2", "FAIL", `${age}; accept, reject or deprecate within 30 days, or declare \`waits-on: <what>\` (a brief to the owner: \`waits-on: the owner (OQ-NN)\`)`);
    }
  }
  decisionIndex(p, dir);
  generated(p);
  for (const rel of p.walk("docs/runbooks").filter((f) => f.endsWith(".md"))) {
    const heads = p.read(rel).split("\n").filter((l) => /^##\s/.test(l)).map((l) => l.replace(/^##\s+/, ""));
    const missing = RUNBOOK_SECTIONS.filter(([, re]) => !heads.some((h) => re.test(h))).map(([n]) => n);
    if (missing.length) p.add(rel, 1, "K5", "FAIL", `runbook is missing section(s): ${missing.join(", ")}`);
  }
}

/** K3: regenerate the decision index in memory and compare ids and statuses with the table under the marker in docs/README.md. */
function decisionIndex(p: Project, files: string[]) {
  const lines = p.read("docs/README.md").split("\n");
  const at = lines.findIndex((l) => l.trim() === "<!-- gen-decision-index -->");
  if (!p.exists("docs/README.md") || (at < 0 && !files.length)) return;
  if (at < 0) { p.add("docs/README.md", 1, "K3", "FAIL", "decisions exist but docs/README.md has no `<!-- gen-decision-index -->` block"); return; }
  const rows = (rest: string[]) => {
    const out: string[] = [];
    for (const l of rest) { if (/^#{1,6}\s/.test(l)) break; const c = l.match(/^\|\s*(\d+)\s*\|.*\|\s*([^|]*?)\s*\|\s*[^|]*\|\s*$/); if (c) out.push(`${c[1]} ${c[2]}`); }
    return out;
  };
  const want = decisionRows(files.map((f) => ({ name: f.split("/").pop()!, text: p.read(f) }))).map((r) => `${r.no} ${r.status}`);
  const have = rows(lines.slice(at + 1));
  if (want.join("\n") !== have.join("\n"))
    p.add("docs/README.md", at + 1, "K3", "FAIL", `decision index does not match docs/decisions/ (expected ${want.length} row(s) [${want.join("; ")}], found ${have.length} [${have.join("; ")}]); run gen-decision-index`);
}
