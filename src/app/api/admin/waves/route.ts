import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";
import { getAllWaves, saveWave } from "@/lib/waves";
import { safeUrl } from "@/lib/metadata";
import type { Wave } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as {
    slug?: string;
    title?: string;
    subject?: string;
    blurb?: string;
    originalName?: string;
    originalUrl?: string;
    originalHandle?: string;
    originalViews?: number;
    originalTwist?: string;
  };

  const subject = (body.subject ?? "").trim();
  const slug = (body.slug || subject)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  if (!subject || !slug || !body.originalUrl || !safeUrl(body.originalUrl)) {
    return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
  }

  const waves = await getAllWaves();
  if (waves.some((wave) => wave.slug === slug)) {
    return NextResponse.json({ ok: false, error: "slug_taken" }, { status: 409 });
  }

  const number = waves.reduce((max, wave) => Math.max(max, wave.number), 0) + 1;
  const wave: Wave = {
    slug,
    number,
    title: (body.title || "The " + subject + " Wave").trim(),
    subject,
    original: {
      id: slug,
      name: body.originalName?.trim() || subject,
      url: body.originalUrl,
      twist: body.originalTwist?.trim() || "The one that started it",
      creatorHandle: body.originalHandle?.replace(/^@/, "") || null,
      postUrl: null,
      branch: "original",
      badge: "original",
      hoursAfter: null,
      views: typeof body.originalViews === "number" ? body.originalViews : null,
      vouches: 0,
      status: "unknown",
      latencyMs: null,
      lastCheckedAt: null,
      health: [],
      sourceUrl: body.originalUrl,
    },
    apps: [],
    createdAt: new Date().toISOString(),
    blurb: (body.blurb ?? "").trim() || "A new wave, just getting started.",
  };

  const saved = await saveWave(wave);
  return NextResponse.json({ ok: saved, slug });
}
