"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Icons, STROKE } from "@/components/icons";
import { Favicon, spring } from "@/components/ui";
import { site } from "@/config/site";
import type { AppEntry, Wave } from "@/lib/types";
import { formatViews } from "@/lib/format";

export function Poster({
  open,
  wave,
  apps,
  onClose,
}: {
  open: boolean;
  wave: Wave;
  apps: AppEntry[];
  onClose: () => void;
}) {
  const posterRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);

  const twists = apps.filter((app) => app.badge !== "straight-copy");
  const clones = apps.filter((app) => app.badge === "straight-copy");
  const featured = [...twists].sort((a, b) => b.vouches - a.vouches).slice(0, 9);

  async function download() {
    if (!posterRef.current) return;
    setBusy(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2,
        backgroundColor: "#FAF9F6",
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `${site.name.toLowerCase()}-${wave.slug}.png`;
      link.href = dataUrl;
      link.click();
      toast("Poster saved", { icon: <Icons.Camera size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    } catch {
      toast("The image didn't save. Try once more", {
        icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-canvas px-3 py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="mb-3 flex w-full max-w-[720px] items-center justify-between">
            <span className="text-[12px] font-semibold text-stone">Poster preview</span>
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                onClick={download}
                whileTap={{ scale: 0.97 }}
                transition={spring}
                disabled={busy}
                className="press inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12.5px] font-semibold text-white disabled:opacity-60"
              >
                <Icons.Camera size={13} strokeWidth={STROKE} absoluteStrokeWidth />
                {busy ? "Saving" : "Download PNG"}
              </motion.button>
              <button
                type="button"
                onClick={onClose}
                className="press inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12.5px] font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)]"
              >
                <Icons.X size={13} strokeWidth={STROKE} absoluteStrokeWidth />
                Close
              </button>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={spring}
            className="w-full max-w-[720px]"
          >
            <div
              ref={posterRef}
              data-poster
              className="rounded-[18px] bg-[#FAF9F6] p-6"
              style={{ boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.07), 0 30px 60px -30px rgba(20,20,19,0.25)" }}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[12px] font-extrabold tracking-[-0.03em]">
                  <svg width="16" height="16" viewBox="0 0 22 22" fill="none" aria-hidden>
                    <circle cx="6.6" cy="11" r="2.1" fill="#141413" />
                    <path d="M11.8 11c1.6 0 1.8-3.4 3.6-3.4M11.8 11c1.6 0 1.8 3.4 3.6 3.4" stroke="#141413" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
                    <circle cx="16.2" cy="7.6" r="1.5" fill="#8D6A12" />
                    <circle cx="16.2" cy="14.4" r="1.5" fill="#2450C8" />
                  </svg>
                  {site.name}
                </span>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-stone-soft">
                  Wave {String(wave.number).padStart(2, "0")}
                </span>
              </div>

              <h1 className="mt-4 text-[26px] font-extrabold leading-[1.08] tracking-[-0.04em]">
                {wave.title}
              </h1>
              <p className="mt-2 font-mono text-[10.5px] tabular text-stone">
                {wave.subject} launched 4 Dec 2026 · 1 Original · {twists.length} Cool Twists · {clones.length} Straight
                Copies
              </p>

              <div className="mt-4 flex items-center gap-2.5 rounded-[12px] bg-white p-3 shadow-[inset_0_0_0_1px_rgba(141,106,18,0.2)]">
                <Favicon url={wave.original.url} name={wave.original.name} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13px] font-extrabold tracking-[-0.02em]">{wave.original.name}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1D8] px-1.5 py-[1px] text-[9px] font-bold text-[#8D6A12]">
                      <Icons.Crown size={8} strokeWidth={STROKE} absoluteStrokeWidth />
                      The Original
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-stone">
                    {wave.original.creatorHandle ? `@${wave.original.creatorHandle}` : ""}
                    {wave.original.views ? ` · ${formatViews(wave.original.views)}` : ""}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {featured.map((app) => (
                  <div key={app.id} className="rounded-[10px] bg-white p-2 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
                    <div className="flex items-center gap-1.5">
                      <Favicon url={app.url} name={app.name} size={14} />
                      <span className="truncate text-[10.5px] font-bold tracking-[-0.01em]">{app.name}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[9.5px] leading-[1.35] text-[#4A4943]">{app.twist}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[rgba(0,0,0,0.07)] pt-2.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-stone-soft">
                  {site.watermark}
                </span>
                <span className="font-mono text-[9.5px] text-stone-soft">
                  {site.credit.label} {site.credit.handle}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
