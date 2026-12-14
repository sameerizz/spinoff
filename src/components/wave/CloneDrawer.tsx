"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Icons, STROKE } from "@/components/icons";
import { Favicon, StatusPill, spring } from "@/components/ui";
import type { AppEntry } from "@/lib/types";
import { laterLabel } from "@/lib/format";

export function CloneDrawer({
  open,
  clones,
  onClose,
  onOpenApp,
}: {
  open: boolean;
  clones: AppEntry[];
  onClose: () => void;
  onOpenApp: (id: string) => void;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <div className="absolute inset-0 bg-[rgba(20,20,19,0.2)] backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={spring}
            className="card-tile relative z-10 flex max-h-[80dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[20px]"
            role="dialog"
            aria-label="The Clone Pile"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[rgba(0,0,0,0.06)] p-4">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-[-0.03em]">
                  <Icons.Layers size={15} strokeWidth={STROKE} absoluteStrokeWidth className="text-stone" />
                  The Clone Pile
                </h2>
                <p className="mt-1 text-[12px] text-stone">
                  {clones.length} sites that rebuilt it 1:1. Same idea, nothing added.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="press grid h-8 w-8 shrink-0 place-items-center rounded-full text-stone hover:bg-[#F2F1EE]"
              >
                <Icons.X size={15} strokeWidth={STROKE} absoluteStrokeWidth />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {clones.map((clone, index) => (
                <motion.button
                  key={clone.id}
                  type="button"
                  onClick={() => onOpenApp(clone.id)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.18) }}
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-2 py-2 text-left transition-colors hover:bg-[#F6F5F1]"
                >
                  <Favicon url={clone.url} name={clone.name} size={22} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[12.5px] font-bold tracking-[-0.01em]">{clone.name}</span>
                      <span className="font-mono text-[10px] tabular text-stone-soft">
                        {laterLabel(clone.hoursAfter) ?? ""}
                      </span>
                    </span>
                    <span className="mt-0.5 line-clamp-1 block text-[11.5px] text-stone">{clone.twist}</span>
                  </span>
                  <StatusPill status={clone.status} compact />
                </motion.button>
              ))}
            </div>
            <div className="border-t border-[rgba(0,0,0,0.06)] px-4 py-3 text-[11px] text-stone-soft">
              Think one of these actually added something? Open it and vouch, or send it in through Add One.
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
