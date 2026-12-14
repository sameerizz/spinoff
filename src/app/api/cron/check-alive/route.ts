import { NextResponse, type NextRequest } from "next/server";
import { checkAll } from "@/lib/health";
import { getAllWaves, saveWave } from "@/lib/waves";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  if (request.headers.get("authorization") === `Bearer ${secret}`) return true;
  return request.nextUrl.searchParams.get("secret") === secret;
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const waves = await getAllWaves();
  const summary: { slug: string; online: number; slow: number; offline: number }[] = [];

  for (const wave of waves) {
    const [original] = await checkAll([wave.original]);
    const apps = await checkAll(wave.apps);
    await saveWave({ ...wave, original: original ?? wave.original, apps });
    summary.push({
      slug: wave.slug,
      online: apps.filter((app) => app.status === "online").length,
      slow: apps.filter((app) => app.status === "slow").length,
      offline: apps.filter((app) => app.status === "offline").length,
    });
  }

  return NextResponse.json({ ok: true, at: new Date().toISOString(), summary });
}
