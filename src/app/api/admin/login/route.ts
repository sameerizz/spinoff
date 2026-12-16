import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { secret?: string };
  const expected = process.env.ADMIN_SECRET;

  // No passcode configured is a setup state, not a server error: say so plainly
  // so the page can tell the owner what to do instead of showing a 500.
  if (!expected) {
    return NextResponse.json(
      { ok: false, error: "not_configured", message: "Set ADMIN_SECRET to turn on curation." },
      { status: 200 },
    );
  }
  if (!body.secret || body.secret !== expected) {
    return NextResponse.json({ ok: false, error: "wrong_passcode" }, { status: 401 });
  }
  const token = adminToken();
  if (!token) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 200 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
