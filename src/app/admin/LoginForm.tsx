"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icons, STROKE } from "@/components/icons";
import { site } from "@/config/site";

export function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ secret }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: string };
      if (data.error === "not_configured") {
        setError(data.message ?? "Curation is not configured on this deployment yet.");
        return;
      }
      if (!res.ok || data.ok === false) {
        setError("That passcode didn't match");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="card-tile w-full max-w-[360px] rounded-[20px] p-5">
        <div className="flex items-center gap-2">
          <Icons.Crown size={16} strokeWidth={STROKE} absoluteStrokeWidth className="text-[#8D6A12]" />
          <span className="text-[13px] font-extrabold tracking-[-0.03em]">{site.name} admin</span>
        </div>
        <p className="mt-1.5 text-[12px] text-stone">Paste the passcode to review submissions and add waves.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="mt-4"
        >
          <input
            type="password"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            placeholder="Passcode"
            autoComplete="current-password"
            className="w-full rounded-[10px] bg-white px-3 py-2.5 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
          />
          {error ? <p className="mt-2 text-[11.5px] text-[#B23B32]">{error}</p> : null}
          {!configured ? (
            <p className="mt-2 text-[11.5px] text-[#B23B32]">ADMIN_SECRET is not set on this deployment yet.</p>
          ) : null}
          <button
            type="submit"
            disabled={busy || !secret}
            className="press mt-3 w-full rounded-full bg-ink py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Checking" : "Unlock"}
          </button>
        </form>
        <a href="/" className="mt-3 block text-center text-[11.5px] text-stone hover:text-ink">
          Back to the map
        </a>
      </div>
    </main>
  );
}
