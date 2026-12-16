import { NextResponse, type NextRequest } from "next/server";
import { getAllWaves } from "@/lib/waves";

export const dynamic = "force-dynamic";

/**
 * Counts for a whole wave. This lives in a route handler on purpose: the
 * Durable Object binding is reliably available here, and the page asks for
 * these after it renders instead of depending on it during the render.
 */
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  const waves = await getAllWaves();
  const wave = waves.find((item) => item.slug === slug) ?? waves[0];
  if (!wave) return NextResponse.json({ counts: {} });

  const counts: Record<string, number> = {};
  counts[wave.original.id] = wave.original.vouches;
  for (const app of wave.apps) counts[app.id] = app.vouches;
  return NextResponse.json({ counts });
}
