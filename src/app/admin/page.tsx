import { cookies } from "next/headers";
import type { Metadata } from "next";
import { ADMIN_COOKIE, isAdmin } from "@/lib/auth";
import { getAllWaves, getSubmissions } from "@/lib/waves";
import { AdminClient } from "./AdminClient";
import { LoginForm } from "./LoginForm";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Admin - ${site.name}`,
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const store = await cookies();
  const authed = isAdmin(store.get(ADMIN_COOKIE)?.value);

  if (!authed) {
    return <LoginForm configured={!!process.env.ADMIN_SECRET} />;
  }

  const [submissions, waves] = await Promise.all([getSubmissions(), getAllWaves()]);
  return (
    <AdminClient
      submissions={submissions.filter((item) => item.status === "pending")}
      waves={waves.map((wave) => ({
        slug: wave.slug,
        number: wave.number,
        subject: wave.subject,
        count: wave.apps.length,
        online: wave.apps.filter((app) => app.status === "online").length,
      }))}
    />
  );
}
