<!-- layer: knowledge · status: living · generated: supabase (supabase/migrations/0001_init.sql, supabase/migrations/0002_policies.sql) @ abc1234 · verified: 2026-10-06 -->
# Schema

Generated from supabase (supabase/migrations/0001_init.sql, supabase/migrations/0002_policies.sql). Do not edit by hand: run `bun run scripts/gen-schema.ts <project-root>` and commit the result.

## Entity-relationship diagrams

### Diagram 1 of 1: posts, profiles

```mermaid
erDiagram
  posts {
    uuid id PK
    uuid author_id FK
    varchar_120_ title
    timestamp_with_time_zone published_at
  }
  profiles {
    uuid id PK
    text handle UK
    text bio
  }
  posts }o--|| profiles : "author_id"
```

## Tables

### posts

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| author_id | uuid | no | FK | profiles.id |
| title | varchar(120) | no | - | - |
| published_at | timestamp with time zone | yes | - | - |

### profiles

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| handle | text | no | UNIQUE | - |
| bio | text | yes | - | - |

## Policies and roles

- Row-level security enabled on: profiles

| Table | Policy | Command | Roles | Expression |
| --- | --- | --- | --- | --- |
| posts | read posts | SELECT | public | using: published_at is not null |
| profiles | own profile | ALL | authenticated | using: id = auth.uid(); with check: id = auth.uid() |
