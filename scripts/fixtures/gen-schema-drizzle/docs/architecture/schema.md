<!-- layer: knowledge · status: living · generated: drizzle (src/db/schema.ts) @ abc1234 · verified: 2026-10-06 -->
# Schema

Generated from drizzle (src/db/schema.ts). Do not edit by hand: run `bun run scripts/gen-schema.ts <project-root>` and commit the result.

## Entity-relationship diagrams

### Diagram 1 of 1: audit_log, post_tags, posts, tags, users

```mermaid
erDiagram
  audit_log {
    integer id PK
    text note
  }
  post_tags {
    uuid post_id PK, FK
    text tag_slug PK, FK
  }
  posts {
    uuid id PK
    uuid author_id FK
    text title
    text body
    integer views
  }
  tags {
    text slug PK
    boolean featured
  }
  users {
    uuid id PK
    text email UK
    text display_name
    timestamp created_at
  }
  post_tags }o--|| posts : "post_id"
  post_tags }o--|| tags : "tag_slug"
  posts }o--|| users : "author_id"
```

## Tables

### audit_log

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | integer | no | PK | - |
| note | text | yes | - | - |

### post_tags

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| post_id | uuid | no | PK, FK | posts.id |
| tag_slug | text | no | PK, FK | tags.slug |

### posts

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| author_id | uuid | no | FK | users.id |
| title | text | no | - | - |
| body | text | yes | - | - |
| views | integer | no | - | - |

### tags

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| slug | text | no | PK | - |
| featured | boolean | no | - | - |

### users

| Column | Type | Nullable | Keys | References |
| --- | --- | --- | --- | --- |
| id | uuid | no | PK | - |
| email | text | no | UNIQUE | - |
| display_name | text | yes | - | - |
| created_at | timestamp | no | - | - |

## Policies and roles

- Row-level security enabled on: posts
- Policy posts_owner_only on posts (for all, to authenticated)
