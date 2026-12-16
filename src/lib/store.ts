import path from "node:path";
import { list, put } from "@vercel/blob";

/**
 * Storage adapter.
 *
 * The whole app reads and writes JSON documents, so the backend is a detail:
 *
 *   BLOB_READ_WRITE_TOKEN set -> Vercel Blob
 *   GITHUB_STORE_TOKEN set    -> a store branch in the repo (no provisioning)
 *   DATABASE_URL set          -> Postgres (drizzle schema in lib/db/schema.ts)
 *   none of the above         -> local .data/ folder (development)
 *
 * Reads never throw: if a backend is unreachable the caller falls back to the
 * seed data that ships in the repo, so the site can never go dark because of a
 * storage hiccup.
 *
 * The GitHub backend exists so the app can persist writes on a plan where no
 * Blob store or database is available yet: documents are committed to a
 * separate branch, which keeps the main branch clean and stops every write from
 * triggering a redeploy.
 */

const PREFIX = "spinoff";
const LOCAL_DIR = path.join(process.cwd(), ".data");

export type Backend = "kv" | "blob" | "github" | "postgres" | "file";

type KvBinding = {
  get(key: string, type?: "json" | "text"): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
};

let kvPromise: Promise<KvBinding | null> | null = null;

/** The Workers KV binding, when this is running on Cloudflare. */
async function getKv(): Promise<KvBinding | null> {
  if (!kvPromise) {
    kvPromise = (async () => {
      try {
        const mod = await import("@opennextjs/cloudflare");
        const context = await mod.getCloudflareContext({ async: true });
        const env = context.env as Record<string, unknown>;
        return (env.SPINOFF_KV as KvBinding) ?? null;
      } catch {
        return null;
      }
    })();
  }
  return kvPromise;
}

export function storageBackend(): Backend {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  if (process.env.GITHUB_STORE_TOKEN && process.env.GITHUB_STORE_REPO) return "github";
  if (process.env.DATABASE_URL) return "postgres";
  return "file";
}

const GH_API = "https://api.github.com";
const GH_BRANCH = process.env.GITHUB_STORE_BRANCH ?? "store";
const GH_REPO = process.env.GITHUB_STORE_REPO ?? "";

function ghHeaders(): Record<string, string> {
  return {
    authorization: `Bearer ${process.env.GITHUB_STORE_TOKEN ?? ""}`,
    accept: "application/vnd.github+json",
    "user-agent": "spinoff-store",
    "content-type": "application/json",
  };
}

async function ghRead<T>(key: string): Promise<T | null> {
  const path = `.data/${key}.json`;
  const res = await fetch(
    `${GH_API}/repos/${GH_REPO}/contents/${path}?ref=${GH_BRANCH}`,
    { headers: ghHeaders(), cache: "no-store" },
  );
  if (!res.ok) return null;
  const body = (await res.json()) as { content?: string };
  if (!body.content) return null;
  const decoded = Buffer.from(body.content, "base64").toString("utf8");
  return JSON.parse(decoded) as T;
}

async function ghWrite<T>(key: string, value: T): Promise<void> {
  const path = `.data/${key}.json`;
  const current = await fetch(
    `${GH_API}/repos/${GH_REPO}/contents/${path}?ref=${GH_BRANCH}`,
    { headers: ghHeaders(), cache: "no-store" },
  );
  const sha = current.ok ? ((await current.json()) as { sha?: string }).sha : undefined;
  const res = await fetch(`${GH_API}/repos/${GH_REPO}/contents/${path}`, {
    method: "PUT",
    headers: ghHeaders(),
    body: JSON.stringify({
      message: `store: ${key}`,
      branch: GH_BRANCH,
      content: Buffer.from(JSON.stringify(value, null, 2)).toString("base64"),
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`github store write failed: ${res.status} ${await res.text()}`);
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
    // Imported lazily: Workers has no filesystem, and this path is dev-only.
    const { promises: fs } = await import("node:fs");
    const raw = await fs.readFile(path.join(LOCAL_DIR, `${key}.json`), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeFileDoc<T>(key: string, value: T): Promise<void> {
  const { promises: fs } = await import("node:fs");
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
    const kv = await getKv();
    if (kv) return (await kv.get(key, "json")) as T | null;
    switch (storageBackend()) {
      case "blob":
        return await readBlob<T>(key);
      case "github":
        return await ghRead<T>(key);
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
    const kv = await getKv();
    if (kv) {
      await kv.put(key, JSON.stringify(value));
      return true;
    }
    switch (storageBackend()) {
      case "blob":
        await writeBlob(key, value);
        return true;
      case "github":
        await ghWrite(key, value);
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
