import { NextResponse } from "next/server";
import { addVouch } from "@/lib/waves";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { slug?: string; appId?: string };
    if (!body.slug || !body.appId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const count = await addVouch(body.slug, body.appId);
    return NextResponse.json({ ok: true, count });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
