import type { CuratorBadge, LiveStatus } from "@/lib/types";

export function formatViews(n: number | null): string | null {
  if (n == null) return null;
  if (n >= 1_000_000_000) return `${trim(n / 1_000_000_000)}B views`;
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M views`;
  if (n >= 1_000) return `${trim(n / 1_000)}K views`;
  return `${n} views`;
}

function trim(n: number): string {
  const rounded = n >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
  return String(rounded);
}

/** "3 hrs later", "Day 2", "1 week later" - never a raw timestamp. */
export function laterLabel(hours: number | null): string | null {
  if (hours == null) return null;
  if (hours < 1) return "minutes later";
  if (hours < 24) return `${hours} ${hours === 1 ? "hr" : "hrs"} later`;
  const days = Math.round(hours / 24);
  if (days < 7) return `Day ${days}`;
  const weeks = Math.round(days / 7);
  return `${weeks} ${weeks === 1 ? "week" : "weeks"} later`;
}

/** Plain-English "how long ago" for health checks. */
export function agoLabel(iso: string | null): string {
  if (!iso) return "not checked yet";
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (mins < 1) return "just now";
  if (mins === 1) return "1 min ago";
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} ${hrs === 1 ? "hr" : "hrs"} ago`;
  const days = Math.round(hrs / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0] ?? url;
  }
}

export function faviconFor(url: string, size = 64): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(url))}&sz=${size}`;
}

export const STATUS_COPY: Record<LiveStatus, { label: string; detail: string }> = {
  online: { label: "Online", detail: "Working right now" },
  slow: { label: "Slow", detail: "Up, but taking its time" },
  offline: { label: "Offline", detail: "Not answering right now" },
  unknown: { label: "Checking", detail: "First check running" },
};

export const BADGE_COPY: Record<CuratorBadge, string> = {
  original: "The Original",
  "worth-trying": "Worth Trying",
  "hidden-gem": "Hidden Gem",
  "straight-copy": "Straight Copy",
};

/** Share of successful checks, phrased for humans. */
export function uptimeLabel(health: { ok: boolean }[]): string | null {
  if (health.length === 0) return null;
  const ok = health.filter((h) => h.ok).length;
  const pct = Math.round((ok / health.length) * 100);
  return `Working ${pct}% of the time`;
}
