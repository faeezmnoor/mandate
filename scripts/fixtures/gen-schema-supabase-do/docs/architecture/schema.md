<!-- layer: knowledge · status: living · generated: supabase (supabase/migrations/0001_init.sql, supabase/migrations/0002_do_policies.sql, supabase/migrations/0003_retire_and_dynamic.sql) @ abc1234 · verified: 2026-10-06 -->
# Schema

Generated from supabase (supabase/migrations/0001_init.sql, supabase/migrations/0002_do_policies.sql, supabase/migrations/0003_retire_and_dynamic.sql). Do not edit by hand: run `bun run scripts/gen-schema.ts <project-root>` and commit the result.

## Entity-relationship diagrams

### Diagram 1 of 1: accounts, notes

```mermaid
erDiagram
  accounts {
    uuid id PK
    uuid owner_id
    text plan
  }
  notes {
    uuid id PK
    uuid account_id FK
  }
  notes }o--|| accounts : "account_id"
```

## Tables

### accounts

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| owner_id | uuid | no | - | - |
| plan | text | yes | - | - |

### notes

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| account_id | uuid | no | FK | accounts.id |

## Policies and roles

- Row-level security enabled on: accounts, notes
- Dynamic policy, read the migration: `format('create policy %I on public.%I for delete using (false)', 'no delete ' || t, t)`

| Table | Policy | Command | Roles | Expression |
| --- | --- | --- | --- | --- |
| accounts | owner reads account | SELECT | authenticated | using: owner_id = auth.uid() |
| notes | members read notes | SELECT | authenticated | using: account_id in (select id from public.accounts where owner_id = auth.uid()) |
