import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";
import { getAllWaves, saveWave, setVouchDelta } from "@/lib/waves";
import { safeUrl } from "@/lib/metadata";
import type { AppEntry, BranchKey, CuratorBadge } from "@/lib/types";

export const dynamic = "force-dynamic";

const BRANCHES: BranchKey[] = ["watch", "play", "vibe", "niche"];
const BADGES: CuratorBadge[] = ["worth-trying", "hidden-gem", "straight-copy"];

type Incoming = {
  url?: string;
  name?: string;
  twist?: string;
  creatorHandle?: string | null;
  postUrl?: string | null;
  branch?: string;
  badge?: string;
  hoursAfter?: number | null;
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

function toEntry(item: Incoming): AppEntry | null {
  if (!item.url || !safeUrl(item.url)) return null;
  const name = (item.name ?? "").trim().slice(0, 60);
  if (!name) return null;
  const branch = BRANCHES.includes(item.branch as BranchKey) ? (item.branch as BranchKey) : "vibe";
  const badge = BADGES.includes(item.badge as CuratorBadge) ? (item.badge as CuratorBadge) : "worth-trying";
  return {
    id: slugify(name) + "-" + Math.random().toString(36).slice(2, 5),
    name,
    url: item.url,
    twist: (item.twist ?? "").trim().slice(0, 160) || "No twist written yet",
    creatorHandle: item.creatorHandle?.replace(/^@/, "") || null,
    postUrl: item.postUrl || null,
    branch,
    badge,
    hoursAfter: typeof item.hoursAfter === "number" ? item.hoursAfter : null,
    views: null,
    vouches: 0,
    status: "unknown",
    latencyMs: null,
    lastCheckedAt: null,
    health: [],
    sourceUrl: item.url,
  };
}

export async function POST(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { waveSlug?: string; items?: Incoming[] };
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === body.waveSlug) ?? waves[0];
  if (!wave) return NextResponse.json({ ok: false, error: "no_wave" }, { status: 404 });

  const entries = (body.items ?? []).map(toEntry).filter((entry): entry is AppEntry => !!entry);
  if (entries.length === 0) return NextResponse.json({ ok: false, error: "nothing_valid" }, { status: 400 });

  wave.apps.push(...entries);
  const saved = await saveWave(wave);
  return NextResponse.json({ ok: saved, added: entries.length });
}

export async function PATCH(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as {
    waveSlug?: string;
    appId?: string;
    twist?: string;
    badge?: CuratorBadge;
    clearVouches?: boolean;
  };
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === body.waveSlug) ?? waves[0];
  if (!wave || !body.appId) return NextResponse.json({ ok: false }, { status: 400 });

  const app = wave.apps.find((item) => item.id === body.appId);
  if (!app) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  if (typeof body.twist === "string" && body.twist.trim()) app.twist = body.twist.trim().slice(0, 160);
  if (body.badge && BADGES.includes(body.badge)) app.badge = body.badge;
  // Resetting means dropping the stored delta, so the seed count comes back.
  // Setting an absolute number here would fight the delta model and drift.
  if (body.clearVouches === true) await setVouchDelta(wave.slug, app.id, 0);

  const saved = await saveWave(wave);
  return NextResponse.json({ ok: saved });
}

export async function DELETE(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { waveSlug?: string; appId?: string };
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === body.waveSlug) ?? waves[0];
  if (!wave || !body.appId) return NextResponse.json({ ok: false }, { status: 400 });
  wave.apps = wave.apps.filter((item) => item.id !== body.appId);
  const saved = await saveWave(wave);
  return NextResponse.json({ ok: saved });
}
