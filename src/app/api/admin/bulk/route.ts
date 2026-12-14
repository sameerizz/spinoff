import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";
import { fetchSiteMeta, safeUrl } from "@/lib/metadata";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Paste a list of links, get back titles and descriptions to review. */
export async function POST(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { urls?: string[] };
  const urls = (body.urls ?? [])
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
    .slice(0, 50);

  const drafts: { url: string; name: string; twist: string; ok: boolean }[] = [];
  for (const url of urls) {
    if (!safeUrl(url)) {
      drafts.push({ url, name: "", twist: "", ok: false });
      continue;
    }
    const meta = await fetchSiteMeta(url);
    drafts.push({ url, name: meta.title ?? "", twist: meta.description ?? "", ok: meta.ok });
  }
  return NextResponse.json({ ok: true, drafts });
}
