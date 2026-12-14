import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";
import { checkAll } from "@/lib/health";
import { getAllWaves, saveWave } from "@/lib/waves";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const store = await cookies();
  if (!isAdmin(store.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { waveSlug?: string };
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === body.waveSlug) ?? waves[0];
  if (!wave) return NextResponse.json({ ok: false }, { status: 404 });

  const [original] = await checkAll([wave.original]);
  const apps = await checkAll(wave.apps);
  await saveWave({ ...wave, original: original ?? wave.original, apps });
  return NextResponse.json({
    ok: true,
    online: apps.filter((app) => app.status === "online").length,
    slow: apps.filter((app) => app.status === "slow").length,
    offline: apps.filter((app) => app.status === "offline").length,
  });
}
