import { NextResponse } from "next/server";
import { addVouch } from "@/lib/waves";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { slug?: string; appId?: string };
    if (!body.slug || !body.appId) {
      return NextResponse.json({ ok: false, error: "missing_fields" }, { status: 400 });
    }
    const result = await addVouch(body.slug, body.appId);
    if (!result.persisted) {
      return NextResponse.json({ ok: false, error: "storage_unavailable" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, count: result.count });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
