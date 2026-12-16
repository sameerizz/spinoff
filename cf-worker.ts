// Cloudflare entry. Wraps the OpenNext worker so a Cron Trigger can run the
// live-status pinger every 30 minutes without any external scheduler.
import { default as handler } from "./.open-next/worker.js";

type Env = {
  CRON_SECRET?: string;
  SPINOFF_KV?: unknown;
  [key: string]: unknown;
};

type CronController = { cron: string; scheduledTime: number };

type DoStorage = {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: number): Promise<void>;
  delete(key: string): Promise<boolean>;
  list<T>(): Promise<Map<string, T>>;
};

type DoState = { storage: DoStorage };

/**
 * One counter object per wave. Durable Objects handle requests for a given name
 * one at a time, so concurrent vouches cannot clobber each other the way a KV
 * read-modify-write does.
 */
export class VouchCounter {
  private storage: DoStorage;

  constructor(state: DoState) {
    this.storage = state.storage;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const app = url.searchParams.get("app") ?? "";

    if (url.pathname === "/increment") {
      const current = (await this.storage.get<number>(app)) ?? 0;
      const next = current + 1;
      await this.storage.put(app, next);
      return Response.json({ count: next });
    }

    if (url.pathname === "/counts") {
      // Ask for explicit ids: listing storage is the one call that behaves
      // differently across storage backends, and the caller knows the ids.
      const ids = (await request.json().catch(() => [])) as string[];
      const counts: Record<string, number> = {};
      for (const id of ids) {
        const value = await this.storage.get<number>(id);
        if (typeof value === "number") counts[id] = value;
      }
      return Response.json(counts);
    }

    if (url.pathname === "/clear") {
      await this.storage.delete(app);
      return Response.json({ ok: true });
    }

    return new Response("not found", { status: 404 });
  }
}

export default {
  fetch: handler.fetch,
  async scheduled(controller: CronController, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }) {
    const origin = "https://whofirst.workers.dev";
    const secret = env.CRON_SECRET ?? "";
    ctx.waitUntil(
      fetch(`${origin}/api/cron/check-alive`, {
        headers: { authorization: `Bearer ${secret}` },
      })
        .then((response) => response.text())
        .catch(() => "cron fetch failed"),
    );
  },
};
