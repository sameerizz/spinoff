"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Icons, STROKE } from "@/components/icons";
import { spring } from "@/components/ui";

export type FilterKey = "all" | "worth" | "gems" | "online";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "worth", label: "Worth Trying" },
  { key: "gems", label: "Hidden Gems" },
  { key: "online", label: "Online Only" },
];

export function FilterBar({
  filter,
  onFilter,
  query,
  onQuery,
  shown,
  total,
}: {
  filter: FilterKey;
  onFilter: (key: FilterKey) => void;
  query: string;
  onQuery: (value: string) => void;
  shown: number;
  total: number;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 sm:pb-5">
      <div className="floating-pill pointer-events-auto flex w-full max-w-[620px] flex-wrap items-center gap-1 rounded-[22px] px-1.5 py-1.5 sm:flex-nowrap sm:rounded-full sm:pr-2">
        <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onFilter(item.key)}
              className="press relative shrink-0 rounded-full px-2.5 py-1.5 text-[12px] font-semibold"
              aria-pressed={filter === item.key}
            >
              {filter === item.key ? (
                <motion.span
                  layoutId="filter-pill"
                  className="absolute inset-0 rounded-full bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07),0_1px_2px_rgba(20,20,19,0.08)]"
                  transition={spring}
                />
              ) : null}
              <span className={`relative ${filter === item.key ? "text-ink" : "text-stone"}`}>{item.label}</span>
            </button>
          ))}
        </div>

        <span className="hidden h-4 w-px bg-[rgba(0,0,0,0.08)] sm:block" />

        <div className="order-last flex w-full items-center gap-1.5 rounded-full bg-[#F6F5F1] px-2.5 py-1.5 sm:order-none sm:w-auto">
          <Icons.Search size={12} strokeWidth={STROKE} absoluteStrokeWidth className="text-stone" />
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Find a twist"
            className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-ink outline-none placeholder:text-stone-soft sm:w-[124px] sm:flex-none"
            aria-label="Search apps"
          />
          <AnimatePresence>
            {query ? (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => onQuery("")}
                className="text-stone-soft hover:text-ink"
                aria-label="Clear search"
              >
                <Icons.X size={12} strokeWidth={STROKE} absoluteStrokeWidth />
              </motion.button>
            ) : null}
          </AnimatePresence>
        </div>
        <span className="hidden shrink-0 pl-1 font-mono text-[10px] tabular text-stone-soft sm:block">
          {shown}/{total}
        </span>
      </div>
    </div>
  );
}
