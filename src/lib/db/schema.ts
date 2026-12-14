import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * The document store, in Postgres. Point DATABASE_URL at any Postgres instance
 * and run `psql $DATABASE_URL -f drizzle/0000_store_docs.sql`; the app switches
 * over on the next request with no other change.
 *
 * Waves, the review queue and vouch counts all live here as JSON documents, so
 * the shape can evolve without a migration each time.
 */
export const storeDocs = pgTable("store_docs", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type StoreDoc = typeof storeDocs.$inferSelect;
