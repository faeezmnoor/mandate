// Tolerant regex-and-scanner parser for Drizzle table definitions (no TypeScript compiler). Handles pg/sqlite/mysql tables, columns, keys, references, pgPolicy, pgRole.
export type Column = { key: string; name: string; type: string; notNull: boolean; pk: boolean; unique: boolean; ref?: { table: string; column: string } };
export type Table = { name: string; varName: string; columns: Column[]; rls: boolean };
export type Policy = { name: string; table?: string; detail: string; command?: string; roles?: string; expr?: string; dynamic?: boolean };
export type Parsed = { tables: Table[]; policies: Policy[]; roles: string[]; rls?: string[] };

/** Blank out comments, keeping strings and newlines, so later scanning never trips on them. */
export function stripComments(s: string): string {
  let out = "", i = 0, q = "";
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (q) { out += c; if (c === "\\") { out += n ?? ""; i += 2; continue; } if (c === q) q = ""; i++; continue; }
    if (c === '"' || c === "'" || c === "`") { q = c; out += c; i++; continue; }
    if (c === "/" && n === "/") { while (i < s.length && s[i] !== "\n") i++; continue; }
    if (c === "/" && n === "*") { i += 2; while (i < s.length && !(s[i] === "*" && s[i + 1] === "/")) i++; i += 2; continue; }
    out += c; i++;
  }
  return out;
}

/** Index of the bracket closing the one at `open` (string-aware), or -1. */
export function closing(s: string, open: number): number {
  let depth = 0, q = "";
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = ""; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c) && --depth === 0) return i;
  }
  return -1;
}

/** Split on commas that are not nested in brackets or strings. */
export function splitTop(s: string): string[] {
  const parts: string[] = [];
  let depth = 0, q = "", start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = ""; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === "," && depth === 0) { parts.push(s.slice(start, i)); start = i + 1; }
  }
  parts.push(s.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

const str = (s: string) => s.match(/^\s*["'`]([^"'`]*)["'`]/)?.[1];

function parseColumn(entry: string): Column | null {
  const m = entry.match(/^["']?([\w$]+)["']?\s*:\s*([\s\S]+)$/);
  if (!m) return null;
  const [, key, expr] = m;
  const call = expr.match(/^(\w+)\s*\(/);
  if (!call) return null;
  const argsEnd = closing(expr, call[0].length - 1);
  const args = expr.slice(call[0].length, argsEnd);
  const chain = expr.slice(argsEnd + 1);
  const length = args.match(/\blength:\s*(\d+)/)?.[1];
  const ref = chain.match(/\.references\(\s*\(\)\s*=>\s*(\w+)\.(\w+)/);
  return {
    key, name: str(args) ?? key, type: length ? `${call[1]}(${length})` : call[1],
    notNull: /\.notNull\(\)/.test(chain), pk: /\.primaryKey\(/.test(chain), unique: /\.unique\(/.test(chain),
    ref: ref ? { table: ref[1], column: ref[2] } : undefined, // table holds a variable name until resolved
  };
}

export function parseDrizzle(sources: string[]): Parsed {
  const tables: Table[] = [], policies: Policy[] = [], roles: string[] = [];
  for (const raw of sources) {
    const src = stripComments(raw);
    for (const m of src.matchAll(/(?:export\s+)?const\s+(\w+)\s*=\s*(?:\w+Table|\w+\.table)\s*(?:<[^>]*>)?\s*\(/g)) {
      const open = m.index! + m[0].length - 1;
      const end = closing(src, open);
      if (end < 0) continue;
      const [nameArg, colsArg = "{}", extra = ""] = splitTop(src.slice(open + 1, end));
      const columns = splitTop(colsArg.replace(/^\{|\}$/g, "")).map(parseColumn).filter((c): c is Column => !!c);
      for (const pk of extra.matchAll(/primaryKey\(\s*\{\s*columns:\s*\[([^\]]*)\]/g))
        for (const id of pk[1].matchAll(/\.(\w+)/g)) { const c = columns.find((x) => x.key === id[1]); if (c) { c.pk = true; c.notNull = true; } }
      for (const c of columns) if (c.pk) c.notNull = true;
      const name = str(nameArg) ?? m[1];
      for (const p of extra.matchAll(/pgPolicy\(\s*["'`]([^"'`]+)["'`]\s*(?:,\s*\{([^}]*)\})?/g))
        policies.push({ name: p[1], table: name, detail: [p[2]?.match(/\bfor:\s*["'](\w+)["']/)?.[1] && `for ${p[2].match(/\bfor:\s*["'](\w+)["']/)![1]}`, p[2]?.match(/\bto:\s*["'](\w+)["']/)?.[1] && `to ${p[2].match(/\bto:\s*["'](\w+)["']/)![1]}`].filter(Boolean).join(", ") });
      tables.push({ name, varName: m[1], columns, rls: /^\s*\.enableRLS\(\)/.test(src.slice(end + 1)) });
    }
    for (const r of src.matchAll(/pgRole\(\s*["'`]([^"'`]+)["'`]/g)) roles.push(r[1]);
    for (const p of src.matchAll(/(?:export\s+)?const\s+\w+\s*=\s*pgPolicy\(\s*["'`]([^"'`]+)["'`]/g)) policies.push({ name: p[1], detail: "" });
  }
  const byVar = new Map(tables.map((t) => [t.varName, t]));
  for (const t of tables) for (const c of t.columns) if (c.ref) {
    const target = byVar.get(c.ref.table);
    const col = target?.columns.find((x) => x.key === c.ref!.column);
    c.ref = target ? { table: target.name, column: col?.name ?? c.ref.column } : undefined;
  }
  return { tables, policies, roles: [...new Set(roles)] };
}
