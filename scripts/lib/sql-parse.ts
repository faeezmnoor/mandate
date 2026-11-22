// Tolerant statement-splitter plus regexes for Supabase/Postgres migrations (no SQL parser): tables, columns, keys, references, RLS, policies, roles.
import { closing, splitTop, type Column, type Parsed, type Policy, type Table } from "./drizzle-parse";

/** Drop comments and split on `;` outside quotes, parentheses and dollar-quoted bodies; function bodies stay inside their statement. */
export function statements(sql: string): string[] {
  const out: string[] = [];
  let cur = "", i = 0, depth = 0;
  while (i < sql.length) {
    const c = sql[i], n = sql[i + 1];
    if (c === "-" && n === "-") { while (i < sql.length && sql[i] !== "\n") i++; continue; }
    if (c === "/" && n === "*") { i += 2; while (i < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) i++; i += 2; cur += " "; continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (j < sql.length && !(sql[j] === c && sql[j + 1] !== c)) j += sql[j] === c ? 2 : 1; cur += sql.slice(i, j + 1); i = j + 1; continue; }
    if (c === "$") { const tag = sql.slice(i).match(/^\$\w*\$/)?.[0]; if (tag) { const end = sql.indexOf(tag, i + tag.length); const stop = end < 0 ? sql.length : end + tag.length; cur += sql.slice(i, stop); i = stop; continue; } }
    if (c === "(") depth++; else if (c === ")") depth--;
    if (c === ";" && depth <= 0) { if (cur.trim()) out.push(cur.trim()); cur = ""; depth = 0; i++; continue; }
    cur += c; i++;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const ID = String.raw`(?:"[^"]+"|\w+)`;
const QNAME = String.raw`(${ID}(?:\s*\.\s*${ID})?)`;
const unq = (s: string) => s.trim().replace(/^"|"$/g, "");
/** `public.` is dropped; any other schema stays as a prefix. */
export const tname = (s: string) => s.split(".").map((x) => unq(x)).filter((x, i, a) => !(a.length > 1 && i === 0 && x.toLowerCase() === "public")).join(".");
const idList = (s: string) => s.split(",").map(unq).filter(Boolean);
const KEYWORD = /\b(not\s+null|null|primary\s+key|references|default|unique|check|constraint|generated|collate)\b/i;

function columnDef(entry: string): Column | null {
  const m = entry.match(new RegExp(String.raw`^(${ID})\s+([\s\S]+)$`));
  if (!m) return null;
  const rest = m[2], kw = rest.match(KEYWORD);
  const type = (kw ? rest.slice(0, kw.index) : rest).trim().replace(/\s+/g, " ").replace(/\(\s*/g, "(").replace(/\s*\)/g, ")").replace(/,(?=\S)/g, ", ");
  if (!type) return null;
  const ref = rest.match(new RegExp(String.raw`\breferences\s+${QNAME}\s*(?:\(\s*(${ID})\s*\))?`, "i"));
  const pk = /\bprimary\s+key\b/i.test(rest);
  return { key: unq(m[1]), name: unq(m[1]), type, notNull: pk || /\bnot\s+null\b/i.test(rest), pk, unique: /\bunique\b/i.test(rest),
    ref: ref ? { table: tname(ref[1]), column: ref[2] ? unq(ref[2]) : "id" } : undefined };
}

/** A table-level constraint (`[constraint n] primary key|unique|foreign key (...) ...`) applied to the table's columns; false when the entry is not one. */
function constraint(t: Table, entry: string): boolean {
  const e = entry.replace(new RegExp(String.raw`^constraint\s+${ID}\s+`, "i"), "");
  const col = (n: string) => t.columns.find((c) => c.name === n);
  let m = e.match(/^primary\s+key\s*\(([^)]*)\)/i);
  if (m) { for (const n of idList(m[1])) { const c = col(n); if (c) { c.pk = true; c.notNull = true; } } return true; }
  m = e.match(/^unique\s*\(([^)]*)\)/i);
  if (m) { const ids = idList(m[1]); if (ids.length === 1 && col(ids[0])) col(ids[0])!.unique = true; return true; }
  m = e.match(new RegExp(String.raw`^foreign\s+key\s*\(([^)]*)\)\s*references\s+${QNAME}\s*(?:\(([^)]*)\))?`, "i"));
  if (m) { const from = idList(m[1]), to = m[3] ? idList(m[3]) : []; from.forEach((n, i) => { const c = col(n); if (c) c.ref = { table: tname(m![2]), column: to[i] ?? "id" }; }); return true; }
  return /^(check|exclude)\b/i.test(e);
}

function alter(t: Table | undefined, action: string, rls: Set<string>) {
  if (!t) return;
  let m: RegExpMatchArray | null;
  if (/^enable\s+row\s+level\s+security\b/i.test(action)) t.rls = true, rls.add(t.name);
  else if (/^disable\s+row\s+level\s+security\b/i.test(action)) t.rls = false, rls.delete(t.name);
  else if ((m = action.match(new RegExp(String.raw`^drop\s+(?:column\s+)?(?:if\s+exists\s+)?(${ID})\s*(?:cascade|restrict)?$`, "i"))) && !/^constraint$/i.test(m[1])) t.columns = t.columns.filter((c) => c.name !== unq(m![1]));
  else if ((m = action.match(/^add\s+(?:column\s+)?(?:if\s+not\s+exists\s+)?([\s\S]+)$/i))) {
    if (!constraint(t, m[1])) { const c = columnDef(m[1]); if (c) t.columns.push(c); }
  } else if ((m = action.match(new RegExp(String.raw`^alter\s+(?:column\s+)?(${ID})\s+(set\s+not\s+null|drop\s+not\s+null|(?:set\s+data\s+)?type\s+([\s\S]+?)(?:\s+using\b[\s\S]*)?)$`, "i")))) {
    const c = t.columns.find((x) => x.name === unq(m![1])); if (!c) return;
    if (/^set\s+not\s+null/i.test(m[2])) c.notNull = true; else if (/^drop\s+not\s+null/i.test(m[2])) c.notNull = c.pk; else if (m[3]) c.type = m[3].trim().replace(/\s+/g, " ");
  }
}

/** Squash whitespace to one line, trim to 100 characters. */
export const oneLine = (s: string) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > 100 ? `${t.slice(0, 97)}...` : t; };

function policy(st: string): Policy | null {
  const m = st.match(new RegExp(String.raw`^create\s+policy\s+(${ID})\s+on\s+${QNAME}\s*([\s\S]*)$`, "i"));
  if (!m) return null;
  const rest = m[3];
  const clause = (kw: RegExp) => { const k = rest.match(kw); if (!k) return ""; const open = k.index! + k[0].length - 1; const end = closing(rest, open); return end < 0 ? "" : rest.slice(open + 1, end); };
  const command = rest.match(/\bfor\s+(all|select|insert|update|delete)\b/i)?.[1].toUpperCase() ?? "ALL";
  const to = rest.match(/\bto\s+([\s\S]+?)(?=\s+(?:using|with\s+check)\b|$)/i)?.[1];
  const using = clause(/\busing\s*\(/i), check = clause(/\bwith\s+check\s*\(/i);
  const expr = [using && `using: ${oneLine(using)}`, check && `with check: ${oneLine(check)}`].filter(Boolean).join("; ");
  return { name: unq(m[1]), table: tname(m[2]), detail: "", command, roles: to ? idList(to).join(", ") : "public", expr: expr || "-" };
}

/** A literal SQL string `'...'` (doubled quotes unescaped) that is the whole argument of `execute`, optionally followed by `using ...`; null when the argument is built from variables. */
function literalExecute(arg: string): string | null {
  const q = arg.match(/^(\$\w*\$)([\s\S]*?)\1\s*(?:using\b[\s\S]*)?$/i);
  if (q) return q[2];
  const m = arg.match(/^('(?:[^']|'')*')\s*(?:using\b[\s\S]*)?$/i) ?? arg.match(/^format\s*\(\s*('(?:[^']|'')*')\s*\)$/i);
  return m && !/%[sIL%]/.test(m[1]) ? m[1].slice(1, -1).replace(/''/g, "'") : null;
}
const CONTROL = /^(?:begin\b|declare\b|else\b|loop\b|exception\b|end\b[^;]*$|(?:if|elsif|elseif|when|for|foreach|while)\b[\s\S]*?\b(?:then|loop)\b)\s*/i;

/** The statements a `do $$ ... $$` block runs when its SQL is literal: DDL written directly in the body and the text of `execute '...'`, control keywords (begin, if ... then, else, loop ...) stripped. A dynamic `execute` that touches policies, RLS or tables comes back in `dynamic` so the schema can say so instead of understating it. */
export function doBlock(st: string): { sql: string[]; dynamic: string[] } | null {
  const m = st.match(/^do\s+(?:language\s+\w+\s+)?(\$\w*\$)([\s\S]*)\1\s*(?:language\s+\w+)?$/i);
  if (!m) return null;
  const sql: string[] = [], dynamic: string[] = [];
  for (const raw of statements(m[2])) {
    let piece = raw;
    for (let prev = ""; prev !== piece;) { prev = piece; piece = piece.replace(CONTROL, ""); }
    const ex = piece.match(/^execute\s+([\s\S]+)$/i);
    if (!ex) { sql.push(piece); continue; }
    const lit = literalExecute(ex[1].trim());
    if (lit !== null) sql.push(lit);
    else if (/\b(?:polic(?:y|ies)|row\s+level\s+security|(?:create|alter)\s+table)\b/i.test(ex[1])) dynamic.push(oneLine(ex[1]));
  }
  return { sql, dynamic };
}

export function parseSql(sources: string[]): Parsed {
  const tables: Table[] = [], roles: string[] = [];
  let policies: Policy[] = [];
  const rls = new Set<string>();
  const find = (n: string) => tables.find((t) => t.name === n);
  const apply = (st: string) => {
    let m: RegExpMatchArray | null;
    const block = doBlock(st);
    if (block) { for (const x of block.sql.flatMap(statements)) apply(x); for (const d of block.dynamic) policies.push({ name: d, detail: "dynamic policy, read the migration", dynamic: true }); return; }
    if ((m = st.match(new RegExp(String.raw`^create\s+(?:(?:global\s+|local\s+)?(?:temp|temporary|unlogged)\s+)?table\s+(?:if\s+not\s+exists\s+)?${QNAME}\s*\(`, "i")))) {
      const open = m[0].length - 1, end = closing(st, open);
      if (end < 0) return;
      const name = tname(m[1]), t: Table = { name, varName: name, columns: [], rls: false };
      const entries = splitTop(st.slice(open + 1, end));
      for (const e of entries) if (!/^(constraint|primary\s+key|unique|foreign\s+key|check|exclude)\b/i.test(e)) { const c = columnDef(e); if (c) t.columns.push(c); }
      for (const e of entries) constraint(t, e);
      const at = tables.findIndex((x) => x.name === name);
      if (at >= 0) tables.splice(at, 1);
      tables.push(t);
    } else if ((m = st.match(new RegExp(String.raw`^alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?${QNAME}\s+([\s\S]+)$`, "i")))) {
      const t = find(tname(m[1]));
      if (!t) { if (/^enable\s+row\s+level\s+security\b/i.test(m[2])) rls.add(tname(m[1])); return; }
      for (const a of splitTop(m[2])) alter(t, a, rls);
    } else if ((m = st.match(new RegExp(String.raw`^drop\s+table\s+(?:if\s+exists\s+)?([\s\S]+?)(?:\s+(?:cascade|restrict))?$`, "i")))) {
      const gone = new Set(m[1].split(",").map((x) => tname(x.trim())));
      for (let i = tables.length - 1; i >= 0; i--) if (gone.has(tables[i].name)) tables.splice(i, 1);
      policies = policies.filter((p) => !gone.has(p.table ?? ""));
    } else if ((m = st.match(new RegExp(String.raw`^drop\s+policy\s+(?:if\s+exists\s+)?(${ID})\s+on\s+${QNAME}`, "i")))) {
      policies = policies.filter((p) => !(p.name === unq(m![1]) && p.table === tname(m![2])));
    } else if ((m = st.match(new RegExp(String.raw`^create\s+role\s+(?:if\s+not\s+exists\s+)?(${ID})`, "i")))) roles.push(unq(m[1]));
    else { const p = policy(st); if (p) policies.push(p); }
  };
  for (const st of sources.flatMap(statements)) apply(st);
  for (const t of tables) t.rls = t.rls || rls.has(t.name);
  return { tables, policies, roles: [...new Set(roles)], rls: [...rls].sort() };
}
