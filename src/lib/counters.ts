/**
 * Vouch counters on a Durable Object.
 *
 * KV caches reads for up to a minute, so a read-modify-write counter silently
 * loses increments when two people tap at once. A Durable Object serialises
 * writes for its wave, so twenty taps at the same moment land as twenty.
 */

type Stub = { fetch(input: string, init?: RequestInit): Promise<Response> };
type Namespace = { idFromName(name: string): unknown; get(id: unknown): Stub };

let nsPromise: Promise<Namespace | null> | null = null;

async function getNamespace(): Promise<Namespace | null> {
  if (!nsPromise) {
    nsPromise = (async () => {
      try {
        const mod = await import("@opennextjs/cloudflare");
        const context = await mod.getCloudflareContext({ async: true });
        const env = context.env as Record<string, unknown>;
        return (env.VOUCH as Namespace) ?? null;
      } catch {
        return null;
      }
    })();
  }
  return nsPromise;
}

async function call<T>(wave: string, path: string, app?: string): Promise<T | null> {
  const ns = await getNamespace();
  if (!ns) return null;
  const stub = ns.get(ns.idFromName(wave));
  const query = app ? `?app=${encodeURIComponent(app)}` : "";
  const response = await stub.fetch(`https://counter${path}${query}`, { method: "POST" });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

/** Add one vouch and return the stored increment, or null when the object is absent. */
export async function incrementVouch(wave: string, app: string): Promise<number | null> {
  const result = await call<{ count: number }>(wave, "/increment", app);
  return result?.count ?? null;
}

export async function allVouches(wave: string): Promise<Record<string, number> | null> {
  return call<Record<string, number>>(wave, "/all");
}

export async function clearVouch(wave: string, app: string): Promise<boolean> {
  const result = await call<{ ok: boolean }>(wave, "/clear", app);
  return result?.ok ?? false;
}
