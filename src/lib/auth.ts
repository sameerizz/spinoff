import { createHash } from "node:crypto";

export function adminToken(): string | null {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(`${secret}::spinoff-admin`).digest("hex");
}

export function isAdmin(cookieValue: string | undefined | null): boolean {
  const token = adminToken();
  return !!token && !!cookieValue && cookieValue === token;
}

export const ADMIN_COOKIE = "spinoff_admin";
