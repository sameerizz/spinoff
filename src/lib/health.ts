import type { AppEntry, HealthTick, LiveStatus } from "@/lib/types";

const TIMEOUT_MS = 5000;
const SLOW_MS = 1500;
const MAX_TICKS = 24;

const UA = "SpinoffBot/1.0 (+checking if a site is still online)";

async function timedFetch(url: string, method: "HEAD" | "GET"): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
      headers: { "user-agent": UA, accept: "text/html,*/*" },
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** One probe: HEAD first, GET when the server does not like HEAD. */
export async function probe(url: string): Promise<{ ok: boolean; ms: number | null }> {
  const started = Date.now();
  let res = await timedFetch(url, "HEAD");
  if (!res || res.status >= 400) {
    const fallback = await timedFetch(url, "GET");
    if (fallback) res = fallback;
  }
  const ms = Date.now() - started;
  const ok = !!res && res.status < 400;
  return { ok, ms: ok ? ms : null };
}

export function statusFrom(ticks: HealthTick[]): LiveStatus {
  const latest = ticks[ticks.length - 1];
  if (!latest) return "unknown";
  if (!latest.ok) return "offline";
  if (latest.ms != null && latest.ms >= SLOW_MS) return "slow";
  return "online";
}

/** Probe one app and fold the result into its rolling 24-tick history. */
export async function checkApp(app: AppEntry): Promise<AppEntry> {
  const { ok, ms } = await probe(app.url);
  const tick: HealthTick = { at: new Date().toISOString(), ok, ms };
  const health = [...app.health, tick].slice(-MAX_TICKS);
  return {
    ...app,
    health,
    status: statusFrom(health),
    latencyMs: ms,
    lastCheckedAt: tick.at,
  };
}

export async function checkAll(apps: AppEntry[], concurrency = 8): Promise<AppEntry[]> {
  const results: AppEntry[] = [];
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, apps.length) }, async () => {
    while (cursor < apps.length) {
      const index = cursor++;
      const app = apps[index];
      if (!app) continue;
      results[index] = await checkApp(app);
    }
  });
  await Promise.all(workers);
  return results;
}
