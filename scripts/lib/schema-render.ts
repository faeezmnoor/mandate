// Renders parsed schema as docs/architecture/schema.md: Mermaid erDiagram groups of at most 12 tables, one table per entity, policies and roles.
import type { Parsed, Table } from "./drizzle-parse";

export const MAX_GROUP = 12;

/** Connected components by foreign key (alphabetical), packed greedily into groups of at most MAX_GROUP; oversized components are chunked alphabetically. */
export function groupTables(tables: Table[]): Table[][] {
  const by = new Map(tables.map((t) => [t.name, t]));
  const adj = new Map<string, Set<string>>(tables.map((t) => [t.name, new Set<string>()]));
  for (const t of tables) for (const c of t.columns) if (c.ref && by.has(c.ref.table)) { adj.get(t.name)!.add(c.ref.table); adj.get(c.ref.table)!.add(t.name); }
  const seen = new Set<string>(), comps: string[][] = [];
  for (const n of [...by.keys()].sort()) {
    if (seen.has(n)) continue;
    const comp: string[] = [], stack = [n];
    seen.add(n);
    while (stack.length) { const x = stack.pop()!; comp.push(x); for (const y of adj.get(x)!) if (!seen.has(y)) { seen.add(y); stack.push(y); } }
    comps.push(comp.sort());
  }
  comps.sort((a, b) => a[0].localeCompare(b[0]));
  const groups: string[][] = [];
  for (const comp of comps) {
    if (comp.length > MAX_GROUP) { for (let i = 0; i < comp.length; i += MAX_GROUP) groups.push(comp.slice(i, i + MAX_GROUP)); continue; }
    const last = groups[groups.length - 1];
    if (last && last.length + comp.length <= MAX_GROUP) last.push(...comp); else groups.push([...comp]);
  }
  return groups.map((g) => g.sort().map((n) => by.get(n)!));
}

/** Mermaid entity and attribute names: word characters only. */
const ident = (n: string) => n.replace(/[^\w]/g, "_");
const mermaidType = (t: string) => t.replace(/[^\w]/g, "_");

function diagram(group: Table[]): string {
  const names = new Set(group.map((t) => t.name));
  const out = ["erDiagram"];
  for (const t of group) {
    out.push(`  ${ident(t.name)} {`);
    for (const c of t.columns) out.push(`    ${mermaidType(c.type)} ${ident(c.name)}${[c.pk && "PK", c.ref && "FK", c.unique && "UK"].filter(Boolean).join(", ").replace(/^(?=.)/, " ")}`);
    out.push("  }");
  }
  for (const t of group) for (const c of t.columns) if (c.ref && names.has(c.ref.table))
    out.push(`  ${ident(t.name)} }o--${c.notNull ? "||" : "o|"} ${ident(c.ref.table)} : "${c.name.replace(/"/g, "'")}"`);
  return out.join("\n");
}

export function renderSchema(p: Parsed, header: string, source: string): string {
  const tables = [...p.tables].sort((a, b) => a.name.localeCompare(b.name));
  const groups = groupTables(tables);
  const out = [header, "# Schema", "", `Generated from ${source}. Do not edit by hand: run \`bun run scripts/gen-schema.ts <project-root>\` and commit the result.`, "", "## Entity-relationship diagrams", ""];
  groups.forEach((g, i) => out.push(`### Diagram ${i + 1} of ${groups.length}: ${g.map((t) => t.name).join(", ")}`, "", "```mermaid", diagram(g), "```", ""));
  out.push("## Tables", "");
  for (const t of tables) {
    out.push(`### ${t.name}`, "", ...(ident(t.name) !== t.name ? [`Diagram entity: \`${ident(t.name)}\``, ""] : []), "| Column | Type | Nullable | Keys | References |", "| --- | --- | --- | --- | --- |");
    for (const c of t.columns) {
      const keys = [c.pk && "PK", c.unique && "UNIQUE", c.ref && "FK"].filter(Boolean).join(", ") || "-";
      out.push(`| ${c.name} | ${c.type} | ${c.notNull ? "no" : "yes"} | ${keys} | ${c.ref ? `${c.ref.table}.${c.ref.column}` : "-"} |`);
    }
    out.push("");
  }
  out.push("## Policies and roles", "");
  const rls = tables.filter((t) => t.rls).map((t) => t.name);
  const sql = p.policies.filter((x) => x.command && !x.dynamic).sort((a, b) => `${a.table}\0${a.name}`.localeCompare(`${b.table}\0${b.name}`));
  const items = [
    ...(rls.length ? [`- Row-level security enabled on: ${rls.join(", ")}`] : []),
    ...p.policies.filter((x) => x.dynamic).map((x) => `- Dynamic policy, read the migration: \`${x.name.replace(/`/g, "'")}\``),
    ...p.policies.filter((x) => !x.command && !x.dynamic).map((x) => `- Policy ${x.name}${x.table ? ` on ${x.table}` : ""}${x.detail ? ` (${x.detail})` : ""}`),
    ...p.roles.map((r) => `- Role ${r}`),
  ];
  out.push(...(items.length || sql.length ? items : ["none found in schema files"]));
  if (sql.length) {
    const cell = (v: string) => v.replace(/\|/g, "\\|");
    out.push(...(items.length ? [""] : []), "| Table | Policy | Command | Roles | Expression |", "| --- | --- | --- | --- | --- |",
      ...sql.map((x) => `| ${cell(x.table ?? "-")} | ${cell(x.name)} | ${x.command} | ${cell(x.roles ?? "-")} | ${cell(x.expr ?? "-")} |`));
  }
  out.push("");
  return out.join("\n");
}
