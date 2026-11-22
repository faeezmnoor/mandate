import { pgTable, pgPolicy, uuid, text, integer, timestamp, primaryKey, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(), // a comment, with a comma
    body: text("body").default("a, b"),
    views: integer("views").notNull().default(0),
  },
  (t) => [
    pgPolicy("posts_owner_only", { for: "all", to: "authenticated", using: sql`author_id = auth.uid()` }),
  ],
).enableRLS();

export const tags = pgTable("tags", {
  slug: text("slug").primaryKey(),
  featured: boolean("featured").notNull(),
});

export const postTags = pgTable(
  "post_tags",
  {
    postId: uuid("post_id").notNull().references(() => posts.id),
    tagSlug: text("tag_slug").notNull().references(() => tags.slug),
  },
  (t) => ({ pk: primaryKey({ columns: [t.postId, t.tagSlug] }) }),
);

export const auditLog = pgTable("audit_log", {
  id: integer("id").primaryKey(),
  note: text("note"),
});
