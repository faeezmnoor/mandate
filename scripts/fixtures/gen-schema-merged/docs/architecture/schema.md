<!-- layer: knowledge · status: living · generated: drizzle (src/db/schema.ts) + supabase (supabase/migrations/0001_init.sql) @ abc1234 · verified: 2026-10-06 -->
# Schema

Generated from drizzle (src/db/schema.ts) + supabase (supabase/migrations/0001_init.sql). Do not edit by hand: run `bun run scripts/gen-schema.ts <project-root>` and commit the result.

## Entity-relationship diagrams

### Diagram 1 of 1: accounts, notes

```mermaid
erDiagram
  accounts {
    uuid id PK
    text name
  }
  notes {
    uuid id PK
    uuid account_id FK
    text body
  }
  notes }o--|| accounts : "account_id"
```

## Tables

### accounts

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| name | text | no | - | - |

### notes

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| account_id | uuid | no | FK | accounts.id |
| body | text | yes | - | - |

## Policies and roles

- Row-level security enabled on: notes

| Table | Policy | Command | Roles | Expression |
| --- | --- | --- | --- | --- |
| notes | notes of my account | SELECT | authenticated | using: account_id = auth.uid() |
