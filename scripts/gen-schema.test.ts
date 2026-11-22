import { test, expect } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "gen-schema.ts");
const fx = join(import.meta.dir, "fixtures");
const pin = { STANDARD_GEN_COMMIT: "abc1234", STANDARD_GEN_DATE: "2026-10-06" };
const run = (dir: string, ...a: string[]) => Bun.spawnSync(["bun", "run", script, dir, ...a], { env: { ...process.env, ...pin } });
const SCHEMA = "docs/architecture/schema.md";
function tmp(setup: (d: string) => void) { const d = mkdtempSync(join(tmpdir(), "gs-")); setup(d); return d; }
const done = (d: string) => rmSync(d, { recursive: true, force: true });

test("the drizzle fixture renders byte for byte to the committed schema.md", () => {
  const d = tmp((d) => { cpSync(join(fx, "gen-schema-drizzle/src"), join(d, "src"), { recursive: true }); cpSync(join(fx, "gen-schema-drizzle/drizzle.config.ts"), join(d, "drizzle.config.ts")); });
  try {
    expect(run(d).exitCode).toBe(0);
    expect(readFileSync(join(d, SCHEMA), "utf8")).toBe(readFileSync(join(fx, "gen-schema-drizzle", SCHEMA), "utf8"));
  } finally { done(d); }
});

test("--check passes on the committed fixture without pinned env, and fails when the output drifts", () => {
  expect(Bun.spawnSync(["bun", "run", script, join(fx, "gen-schema-drizzle"), "--check"]).exitCode).toBe(0);
  const d = tmp((d) => cpSync(join(fx, "gen-schema-drizzle"), d, { recursive: true }));
  try {
    writeFileSync(join(d, SCHEMA), readFileSync(join(d, SCHEMA), "utf8") + "hand edit\n");
    expect(run(d, "--check").exitCode).toBe(1);
  } finally { done(d); }
});

test("diagrams hold at most 12 tables: 14 unrelated tables make two diagrams", () => {
  const d = tmp((d) => {
    mkdirSync(join(d, "src/db"), { recursive: true });
    const t = Array.from({ length: 14 }, (_, i) => `export const t${i} = pgTable("t${String(i).padStart(2, "0")}", { id: uuid("id").primaryKey() });`);
    writeFileSync(join(d, "src/db/schema.ts"), `import { pgTable, uuid } from "drizzle-orm/pg-core";\n${t.join("\n")}\n`);
  });
  try {
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, SCHEMA), "utf8");
    expect(md.match(/```mermaid/g)?.length).toBe(2);
    expect(md).toContain("### Diagram 2 of 2: t12, t13");
    expect(md).toContain("none found in schema files");
  } finally { done(d); }
});

test("tolerates sqlite tables, quoted keys, comments and a foreign key to a table defined later", () => {
  const d = tmp((d) => {
    mkdirSync(join(d, "app/db"), { recursive: true });
    writeFileSync(join(d, "app/db/schema.ts"), `// pgTable("ghost", {}) in a comment
export const a = sqliteTable("a", { id: integer("id").primaryKey(), "b_id": integer("b_id").references(() => b.id), n: text("n", { length: 40 }) });
export const b = sqliteTable("b", { id: integer("id").primaryKey() });
`);
  });
  try {
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, SCHEMA), "utf8");
    expect(md).not.toContain("ghost");
    expect(md).toContain("| b_id | integer | yes | FK | b.id |");
    expect(md).toContain("| n | text(40) | yes | - | - |");
  } finally { done(d); }
});

const sqlDir = (d: string, sql: string) => { mkdirSync(join(d, "supabase/migrations"), { recursive: true }); writeFileSync(join(d, "supabase/migrations/0001.sql"), sql); };
const genOf = (sql: string) => { const d = tmp((d) => sqlDir(d, sql)); try { expect(run(d).exitCode).toBe(0); return readFileSync(join(d, SCHEMA), "utf8"); } finally { done(d); } };

test("the supabase fixture renders byte for byte to the committed schema.md", () => {
  const d = tmp((d) => cpSync(join(fx, "gen-schema-supabase/supabase"), join(d, "supabase"), { recursive: true }));
  try {
    expect(run(d).exitCode).toBe(0);
    expect(readFileSync(join(d, SCHEMA), "utf8")).toBe(readFileSync(join(fx, "gen-schema-supabase", SCHEMA), "utf8"));
  } finally { done(d); }
});

test("the merged fixture (Drizzle tables, SQL policies) renders byte for byte and --check passes", () => {
  const d = tmp((d) => cpSync(join(fx, "gen-schema-merged"), d, { recursive: true }));
  try {
    rmSync(join(d, SCHEMA), { force: true });
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, SCHEMA), "utf8");
    expect(md).toBe(readFileSync(join(fx, "gen-schema-merged", SCHEMA), "utf8"));
    expect(md.split("\n")[0]).toContain("drizzle (");
    expect(md.split("\n")[0]).toContain("supabase (");
  } finally { done(d); }
  expect(Bun.spawnSync(["bun", "run", script, join(fx, "gen-schema-supabase"), "--check"]).exitCode).toBe(0);
  expect(Bun.spawnSync(["bun", "run", script, join(fx, "gen-schema-merged"), "--check"]).exitCode).toBe(0);
});

test("sql: quoting, schema prefixes, ALTER ADD CONSTRAINT FOREIGN KEY, table-level keys, dollar-quoted bodies and comments", () => {
  const md = genOf(`
-- create table ghost (id int);
create table "public"."a" ("id" bigint, "b_id" bigint, n numeric(10, 2) default 0, constraint a_pk primary key ("id"));
create table b (id bigint primary key, tag text, unique (tag));
create function public.f() returns trigger language plpgsql as $$ begin create table ghost2 (x int); return new; end; $$;
alter table public.a add constraint a_b_fk foreign key (b_id) references public.b (id);
alter table a alter column n set not null;
create policy "p;1" on "public"."a" as restrictive for update to anon, authenticated using (b_id > 1 and
   id < 10);
`);
  expect(md).not.toContain("ghost");
  expect(md).toContain("| id | bigint | no | PK | - |");
  expect(md).toContain("| b_id | bigint | yes | FK | b.id |");
  expect(md).toContain("| n | numeric(10, 2) | no | - | - |");
  expect(md).toContain("| tag | text | yes | UNIQUE | - |");
  expect(md).toContain("| a | p;1 | UPDATE | anon, authenticated | using: b_id > 1 and id < 10 |");
});

test("sql: drop table and drop policy remove what earlier migrations created; an unqualified non-public schema is kept", () => {
  const md = genOf(`create table t (id int primary key, u uuid references auth.users(id)); create table gone (id int);
drop table if exists public.gone; create policy x on t for select using (true); drop policy x on t;`);
  expect(md).not.toContain("### gone");
  expect(md).toContain("| u | uuid | yes | FK | auth.users.id |");
  expect(md).toContain("none found in schema files");
});

test("prisma adapter is a stub: 'adapter not implemented', exit 2", () => {
  const r = run(join(fx, "gen-schema-prisma"));
  expect(r.exitCode).toBe(2);
  expect(r.stderr.toString()).toContain("adapter not implemented");
});

test("a project with no schema exits 2", () => {
  const d = tmp(() => {});
  try { expect(run(d).exitCode).toBe(2); } finally { done(d); }
});

test("sql: identifiers with spaces become valid Mermaid entity and attribute names; the original name is kept in the table section", () => {
  const md = genOf(`create table "order items" (id int primary key, "unit price" numeric not null);
create table lines (id int primary key, oi int references "order items"(id));`);
  const diagram = md.split("```mermaid")[1].split("```")[0];
  expect(diagram).toContain("  order_items {");
  expect(diagram).toContain("numeric unit_price");
  expect(diagram).toContain("lines }o--o| order_items");
  expect(diagram).not.toContain("order items");
  expect(md).toContain("### order items");
  expect(md).toContain("Diagram entity: `order_items`");
});

test("supabase DO blocks: policies, RLS and columns inside do $$ ... $$ and literal execute appear; a policy dropped inside a DO block is retired; dynamic SQL is reported", () => {
  const d = tmp((d) => cpSync(join(fx, "gen-schema-supabase-do/supabase"), join(d, "supabase"), { recursive: true }));
  try {
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, SCHEMA), "utf8");
    expect(md).toBe(readFileSync(join(fx, "gen-schema-supabase-do", SCHEMA), "utf8"));
    expect(md).toContain("| accounts | owner reads account | SELECT | authenticated |");
    expect(md).toContain("| notes | members read notes | SELECT |");
    expect(md).not.toContain("temporary notes access");
    expect(md).toContain("Row-level security enabled on: accounts, notes");
    expect(md).toContain("| plan | text | yes | - | - |");
    expect(md).toContain("- Dynamic policy, read the migration:");
    expect(Bun.spawnSync(["bun", "run", script, join(fx, "gen-schema-supabase-do"), "--check"]).exitCode).toBe(0);
  } finally { done(d); }
});

test("supabase DO blocks: a dynamic execute that touches policies is never dropped, and one that touches nothing relevant adds no row", () => {
  const md = genOf(`create table t (id int primary key);
do $$ begin execute format('create policy %I on t using (true)', 'p'); execute format('grant select on %I to anon', 't'); end $$;`);
  expect(md.match(/Dynamic policy, read the migration/g)?.length).toBe(1);
  const lit = genOf(`create table t (id int primary key);
do $x$ begin execute $q$create policy "dollar quoted" on t for select using (id > 0)$q$; end $x$;`);
  expect(lit).toContain("| t | dollar quoted | SELECT |");
});

test("a gitignored migration is not read in a git repository (a gitignored file is not read: CI sees tracked files only)", () => {
  const d = tmp(() => {});
  const git = (...a: string[]) => Bun.spawnSync(["git", "-C", d, "-c", "user.name=fx", "-c", "user.email=fx@example.com", ...a], { env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } });
  try {
    mkdirSync(join(d, "supabase/migrations"), { recursive: true });
    writeFileSync(join(d, "supabase/migrations/0001_a.sql"), "create table kept_table (id int primary key);\n");
    writeFileSync(join(d, "supabase/migrations/0002_local.sql"), "create table local_only (id int primary key);\n");
    writeFileSync(join(d, ".gitignore"), "supabase/migrations/0002_local.sql\n");
    git("init", "-q"); git("add", "."); git("commit", "-q", "-m", "init");
    expect(run(d).exitCode).toBe(0);
    const md = readFileSync(join(d, SCHEMA), "utf8");
    expect(md).toContain("kept_table");
    expect(md).not.toContain("local_only");
    rmSync(join(d, "supabase/migrations/0002_local.sql"));
    expect(run(d, "--check").exitCode).toBe(0);
  } finally { done(d); }
});
