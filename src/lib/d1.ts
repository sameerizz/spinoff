/**
 * Vouch counters on Cloudflare D1.
 *
 * KV caches reads for up to a minute, so a read-modify-write counter silently
 * loses increments when two people tap at once. D1 gives a single consistent
 * row per app, so the increment is the source of truth.
 */

type D1Prepared = {
  bind(...values: unknown[]): D1Prepared;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};

type D1Database = { prepare(query: string): D1Prepared };

let dbPromise: Promise<D1Database | null> | null = null;

export async function getDb(): Promise<D1Database | null> {
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const mod = await import("@opennextjs/cloudflare");
        const context = await mod.getCloudflareContext({ async: true });
        const env = context.env as Record<string, unknown>;
        return (env.SPINOFF_DB as D1Database) ?? null;
      } catch {
        return null;
      }
    })();
  }
  return dbPromise;
}

/** Add one vouch and return the stored increment, or null when D1 is absent. */
export async function incrementVouch(wave: string, app: string): Promise<number | null> {
  const db = await getDb();
  if (!db) return null;
  const row = await db
    .prepare(
      `INSERT INTO vouches (wave, app, count) VALUES (?, ?, 1)
       ON CONFLICT(wave, app) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(wave, app)
    .first<{ count: number }>();
  return row?.count ?? null;
}

export async function allVouches(wave: string): Promise<Record<string, number> | null> {
  const db = await getDb();
  if (!db) return null;
  const { results } = await db
    .prepare("SELECT app, count FROM vouches WHERE wave = ?")
    .bind(wave)
    .all<{ app: string; count: number }>();
  const counts: Record<string, number> = {};
  for (const row of results) counts[row.app] = row.count;
  return counts;
}

export async function clearVouch(wave: string, app: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  await db.prepare("DELETE FROM vouches WHERE wave = ? AND app = ?").bind(wave, app).run();
  return true;
}
