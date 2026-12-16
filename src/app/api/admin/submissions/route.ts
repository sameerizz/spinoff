import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";
import { getAllWaves, getSubmissions, saveSubmissions, saveWave } from "@/lib/waves";
import type { AppEntry, CuratorBadge } from "@/lib/types";

export const dynamic = "force-dynamic";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

export async function POST(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: "approve" | "reject" | "delete";
    id?: string;
    badge?: CuratorBadge;
    twist?: string;
  };
  if (!body.id || !body.action) return NextResponse.json({ ok: false }, { status: 400 });

  const submissions = await getSubmissions();
  const submission = submissions.find((item) => item.id === body.id);
  if (!submission) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  if (body.action === "delete") {
    await saveSubmissions(submissions.filter((item) => item.id !== body.id));
    return NextResponse.json({ ok: true, deleted: true });
  }

  if (body.action === "reject") {
    submission.status = "rejected";
    await saveSubmissions(submissions);
    return NextResponse.json({ ok: true });
  }

  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === submission.waveSlug) ?? waves[0];
  if (!wave) return NextResponse.json({ ok: false, error: "no_wave" }, { status: 404 });

  const badge: CuratorBadge = body.badge ?? "worth-trying";
  const entry: AppEntry = {
    id: `${slugify(submission.name || submission.url)}-${Math.random().toString(36).slice(2, 5)}`,
    name: submission.name,
    url: submission.url,
    twist: body.twist?.trim() || submission.twist,
    creatorHandle: submission.creatorHandle,
    postUrl: submission.postUrl,
    branch: submission.branch,
    badge,
    hoursAfter: null,
    views: null,
    vouches: 0,
    status: "unknown",
    latencyMs: null,
    lastCheckedAt: null,
    health: [],
    sourceUrl: submission.url,
  };

  wave.apps.push(entry);
  await saveWave(wave);
  submission.status = "approved";
  submission.badge = badge;
  await saveSubmissions(submissions);
  return NextResponse.json({ ok: true, appId: entry.id });
}
