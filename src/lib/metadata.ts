const BLOCKED_HOSTS = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[::1\])/i;

export function safeUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (BLOCKED_HOSTS.test(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export type SiteMeta = { title: string | null; description: string | null; ok: boolean };

/** Read the title and description of a page someone is adding. */
export async function fetchSiteMeta(rawUrl: string): Promise<SiteMeta> {
  const url = safeUrl(rawUrl);
  if (!url) return { title: null, description: null, ok: false };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      cache: "no-store",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; SpinoffBot/1.0; +https://github.com/sameerizz/spinoff)",
        accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return { title: null, description: null, ok: false };
    const html = (await res.text()).slice(0, 200_000);
    const title =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
      html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ??
      null;
    const description =
      html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
      null;
    return {
      title: title ? decodeEntities(title).slice(0, 120) : null,
      description: description ? decodeEntities(description).slice(0, 200) : null,
      ok: true,
    };
  } catch {
    return { title: null, description: null, ok: false };
  } finally {
    clearTimeout(timer);
  }
}
