import { NextResponse, type NextRequest } from "next/server";
import { fetchSiteMeta, safeUrl } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url") ?? "";
  if (!safeUrl(raw)) {
    return NextResponse.json({ title: null, description: null, ok: false }, { status: 400 });
  }
  const meta = await fetchSiteMeta(raw);
  return NextResponse.json(meta);
}
