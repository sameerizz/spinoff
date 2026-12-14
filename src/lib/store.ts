import { promises as fs } from "node:fs";
import path from "node:path";
import { list, put } from "@vercel/blob";

/**
 * Storage adapter.
 *
 * The whole app reads and writes JSON documents, so the backend is a detail:
 *
 *   BLOB_READ_WRITE_TOKEN set -> Vercel Blob (default in production)
 *   DATABASE_URL set          -> Postgres (drizzle schema in lib/db/schema.ts)
 *   neither                   -> local .data/ folder (development)
 *
 * Reads never throw: if a backend is unreachable the caller falls back to the
 * seed data that ships in the repo, so the site can never go dark because of a
 * storage hiccup.
 */

const PREFIX = "spinoff";
const LOCAL_DIR = path.join(process.cwd(), ".data");

export type Backend = "blob" | "postgres" | "file";

export function storageBackend(): Backend {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  if (process.env.DATABASE_URL) return "postgres";
  return "file";
}

async function readBlob<T>(key: string): Promise<T | null> {
  const { blobs } = await list({ prefix: `${PREFIX}/${key}.json`, limit: 1 });
  const blob = blobs[0];
  if (!blob) return null;
  const res = await fetch(blob.url, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

async function writeBlob<T>(key: string, value: T): Promise<void> {
  await put(`${PREFIX}/${key}.json`, JSON.stringify(value), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

async function readFileDoc<T>(key: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(path.join(LOCAL_DIR, `${key}.json`), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeFileDoc<T>(key: string, value: T): Promise<void> {
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(
    path.join(LOCAL_DIR, `${key}.json`),
    JSON.stringify(value, null, 2),
    "utf8",
  );
}

type PgDocRow = { value: unknown };

async function readPostgres<T>(key: string): Promise<T | null> {
  const { query } = await import("@/lib/db/pg");
  const rows = await query<PgDocRow>(
    "select value from store_docs where key = $1 limit 1",
    [key],
  );
  const row = rows[0];
  return row ? (row.value as T) : null;
}

async function writePostgres<T>(key: string, value: T): Promise<void> {
  const { query } = await import("@/lib/db/pg");
  await query(
    `insert into store_docs (key, value, updated_at) values ($1, $2, now())
     on conflict (key) do update set value = $2, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

export async function readDoc<T>(key: string): Promise<T | null> {
  try {
    switch (storageBackend()) {
      case "blob":
        return await readBlob<T>(key);
      case "postgres":
        return await readPostgres<T>(key);
      default:
        return await readFileDoc<T>(key);
    }
  } catch (error) {
    console.error(`[store] read ${key} failed`, error);
    return null;
  }
}

export async function writeDoc<T>(key: string, value: T): Promise<boolean> {
  try {
    switch (storageBackend()) {
      case "blob":
        await writeBlob(key, value);
        return true;
      case "postgres":
        await writePostgres(key, value);
        return true;
      default:
        await writeFileDoc(key, value);
        return true;
    }
  } catch (error) {
    console.error(`[store] write ${key} failed`, error);
    return false;
  }
}
