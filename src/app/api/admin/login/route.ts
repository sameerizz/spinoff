import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { secret?: string };
  const expected = process.env.ADMIN_SECRET;
  if (!expected) {
    return NextResponse.json({ ok: false, error: "ADMIN_SECRET is not set" }, { status: 500 });
  }
  if (!body.secret || body.secret !== expected) {
    return NextResponse.json({ ok: false, error: "Wrong passcode" }, { status: 401 });
  }
  const token = adminToken();
  if (!token) return NextResponse.json({ ok: false }, { status: 500 });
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
