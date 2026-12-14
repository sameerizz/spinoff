"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Icons, STROKE } from "@/components/icons";
import { spring } from "@/components/ui";
import { site } from "@/config/site";
import type { Wave } from "@/lib/types";

export type ViewMode = "map" | "list";

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <rect x="1" y="1" width="20" height="20" rx="6.5" stroke="#141413" strokeOpacity="0.16" />
        <circle cx="6.6" cy="11" r="2.1" fill="#141413" />
        <path d="M8.6 11h3.2" stroke="#141413" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M11.8 11c1.6 0 1.8-3.4 3.6-3.4M11.8 11c1.6 0 1.8 3.4 3.6 3.4" stroke="#141413" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="16.2" cy="7.6" r="1.5" fill="#8D6A12" />
        <circle cx="16.2" cy="14.4" r="1.5" fill="#2450C8" />
      </svg>
      <span className="text-[14px] font-extrabold tracking-[-0.04em]">{site.name}</span>
    </span>
  );
}

export function Header({
  waves,
  wave,
  view,
  onView,
  onSaveImage,
  onAddOne,
  onSwitchWave,
}: {
  waves: Pick<Wave, "slug" | "number" | "subject">[];
  wave: Wave;
  view: ViewMode;
  onView: (view: ViewMode) => void;
  onSaveImage: () => void;
  onAddOne: () => void;
  onSwitchWave: (slug: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-3 sm:pt-4">
      <div className="floating-pill pointer-events-auto flex w-full max-w-[980px] items-center justify-between gap-2 rounded-full py-1.5 pl-3 pr-1.5 sm:pl-4">
        <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-3">
          <Logo />
          <span className="hidden h-4 w-px bg-[rgba(0,0,0,0.09)] sm:block" />
          <div className="relative min-w-0" ref={ref}>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="press flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full px-1.5 py-1 text-[12px] font-semibold text-[#3D3C37] hover:bg-[#F4F3EF] sm:px-2"
            >
              <span className="hidden font-mono text-[10.5px] tabular text-stone sm:inline">
                Wave {String(wave.number).padStart(2, "0")}
              </span>
              <span className="max-w-[86px] truncate sm:max-w-none">{wave.subject}</span>
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.18 }}>
                <Icons.ChevronDown size={13} strokeWidth={STROKE} absoluteStrokeWidth />
              </motion.span>
            </button>
            <AnimatePresence>
              {open ? (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.99 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="card-tile absolute left-0 top-[calc(100%+8px)] w-[240px] overflow-hidden rounded-[14px] p-1"
                >
                  {waves.map((item) => (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => {
                        onSwitchWave(item.slug);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-left text-[12.5px] font-medium hover:bg-[#F6F5F1] ${
                        item.slug === wave.slug ? "bg-[#F6F5F1]" : ""
                      }`}
                    >
                      <span className="truncate">{item.subject}</span>
                      <span className="font-mono text-[10px] tabular text-stone-soft">
                        {String(item.number).padStart(2, "0")}
                      </span>
                    </button>
                  ))}
                  <a
                    href="/admin"
                    className="mt-1 flex items-center gap-1.5 rounded-[10px] border-t border-[rgba(0,0,0,0.06)] px-2.5 py-2 text-[12px] font-semibold text-stone hover:bg-[#F6F5F1]"
                  >
                    <Icons.Plus size={12} strokeWidth={STROKE} absoluteStrokeWidth />
                    Start a new wave
                  </a>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="flex items-center rounded-full bg-[#F2F1EE] p-[3px]">
            {(
              [
                { key: "map" as const, label: "Map", icon: Icons.Network },
                { key: "list" as const, label: "List", icon: Icons.List },
              ]
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onView(item.key)}
                className="press relative flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
                aria-pressed={view === item.key}
              >
                {view === item.key ? (
                  <motion.span
                    layoutId="view-switch"
                    className="absolute inset-0 rounded-full bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(20,20,19,0.08)]"
                    transition={spring}
                  />
                ) : null}
                <span className={`relative flex items-center gap-1.5 ${view === item.key ? "text-ink" : "text-stone"}`}>
                  <item.icon size={13} strokeWidth={STROKE} absoluteStrokeWidth />
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onSaveImage}
            className="press flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-[#3D3C37] hover:bg-[#F4F3EF]"
          >
            <Icons.Camera size={13} strokeWidth={STROKE} absoluteStrokeWidth />
            <span className="hidden md:inline">Save Image</span>
          </button>

          <motion.button
            type="button"
            onClick={onAddOne}
            whileTap={{ scale: 0.97 }}
            transition={spring}
            className="press flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-white shadow-[0_1px_2px_rgba(20,20,19,0.2),0_8px_18px_-10px_rgba(20,20,19,0.5)]"
          >
            <Icons.Plus size={13} strokeWidth={STROKE} absoluteStrokeWidth />
            <span className="hidden sm:inline">Add One</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
