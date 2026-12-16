// Cloudflare entry. Wraps the OpenNext worker so a Cron Trigger can run the
// live-status pinger every 30 minutes without any external scheduler.
import { default as handler } from "./.open-next/worker.js";

type Env = {
  CRON_SECRET?: string;
  SPINOFF_KV?: unknown;
  [key: string]: unknown;
};

type CronController = { cron: string; scheduledTime: number };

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
