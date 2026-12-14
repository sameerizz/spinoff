"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { BRANCH_TINT, BranchGlyph, Icons, STROKE, tint } from "@/components/icons";
import { BadgeChip, Favicon, StatusPill, TimePill, VouchButton, spring } from "@/components/ui";
import { BRANCHES, type AppEntry, type BranchKey, type Wave } from "@/lib/types";
import { formatViews } from "@/lib/format";

type SortKey = "grouped" | "newest" | "vouched" | "fastest" | "online";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "grouped", label: "By branch" },
  { key: "newest", label: "Newest" },
  { key: "vouched", label: "Most Vouched" },
  { key: "fastest", label: "Fastest Copy" },
  { key: "online", label: "Online Now" },
];

function Row({
  app,
  index,
  onOpen,
  onVouch,
  vouched,
}: {
  app: AppEntry;
  index: number;
  onOpen: (id: string) => void;
  onVouch: (id: string) => boolean;
  vouched: boolean;
}) {
  const branch = app.branch === "original" ? "vibe" : (app.branch as BranchKey);
  const t = tint[BRANCH_TINT[branch]];
  const views = formatViews(app.views);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.018, 0.22), ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.button
        type="button"
        onClick={() => onOpen(app.id)}
        whileHover={{ y: -1.5 }}
        whileTap={{ scale: 0.995 }}
        transition={spring}
        className="card-tile group flex w-full items-center gap-3 rounded-[16px] px-3 py-2.5 text-left hover:card-tile-lift"
      >
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]"
          style={{ background: t.soft, boxShadow: `inset 0 0 0 1px ${t.ring}` }}
        >
          <Favicon url={app.url} name={app.name} size={20} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[13.5px] font-bold tracking-[-0.02em]">{app.name}</span>
            <TimePill hours={app.hoursAfter} />
          </span>
          <span className="mt-0.5 line-clamp-1 block text-[12px] text-[#4A4943]">{app.twist}</span>
        </span>

        <span className="hidden shrink-0 items-center gap-2 sm:flex">
          {views ? <span className="font-mono text-[10px] tabular text-stone-soft">{views}</span> : null}
          <BadgeChip badge={app.badge} />
          <StatusPill status={app.status} compact />
        </span>

        <span onClick={(event) => event.stopPropagation()} className="shrink-0">
          <VouchButton count={app.vouches} active={vouched} onVouch={() => onVouch(app.id)} size="md" />
        </span>

        <Icons.ChevronRight
          size={14}
          strokeWidth={STROKE}
          absoluteStrokeWidth
          className="shrink-0 text-stone-soft opacity-0 transition-opacity group-hover:opacity-100"
        />
      </motion.button>
    </motion.div>
  );
}

export function ListView({
  wave,
  apps,
  onOpen,
  onVouch,
  vouchedIds,
}: {
  wave: Wave;
  apps: AppEntry[];
  onOpen: (id: string) => void;
  onVouch: (id: string) => boolean;
  vouchedIds: Set<string>;
}) {
  const [sort, setSort] = useState<SortKey>("grouped");

  const clones = apps.filter((app) => app.badge === "straight-copy");
  const twists = apps.filter((app) => app.badge !== "straight-copy");

  const sorted = (() => {
    const copy = [...twists];
    switch (sort) {
      case "newest":
        return copy.sort((a, b) => (a.hoursAfter ?? 0) - (b.hoursAfter ?? 0));
      case "vouched":
        return copy.sort((a, b) => b.vouches - a.vouches);
      case "fastest":
        return copy.sort((a, b) => (a.hoursAfter ?? 9999) - (b.hoursAfter ?? 9999));
      case "online":
        return copy.sort((a, b) => {
          const rank = { online: 0, slow: 1, unknown: 2, offline: 3 } as const;
          return rank[a.status] - rank[b.status] || b.vouches - a.vouches;
        });
      default:
        return copy;
    }
  })();

  return (
    <div className="mx-auto w-full max-w-[760px] px-3 pb-24 pt-2">
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {SORTS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSort(item.key)}
            className={`press rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
              sort === item.key
                ? "bg-ink text-white shadow-[0_1px_2px_rgba(20,20,19,0.2)]"
                : "bg-white text-stone shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)] hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {sort === "grouped" ? (
        <div className="space-y-6">
          {(Object.keys(BRANCHES) as BranchKey[]).map((branch) => {
            const items = twists.filter((app) => app.branch === branch);
            if (items.length === 0) return null;
            const t = tint[BRANCH_TINT[branch]];
            return (
              <section key={branch}>
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className="grid h-[22px] w-[22px] place-items-center rounded-[7px]"
                    style={{ background: t.soft, color: t.ink, boxShadow: `inset 0 0 0 1px ${t.ring}` }}
                  >
                    <BranchGlyph branch={branch} size={12} />
                  </span>
                  <h2 className="whitespace-nowrap text-[12.5px] font-bold tracking-[-0.01em]">{BRANCHES[branch].label}</h2>
                  <span className="font-mono text-[10px] tabular text-stone-soft">{items.length}</span>
                  <span className="hidden truncate text-[11.5px] text-stone-soft sm:block">{BRANCHES[branch].blurb}</span>
                </div>
                <div className="space-y-1.5">
                  {items.map((app, index) => (
                    <Row
                      key={app.id}
                      app={app}
                      index={index}
                      onOpen={onOpen}
                      onVouch={onVouch}
                      vouched={vouchedIds.has(app.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="space-y-1.5">
          {sorted.map((app, index) => (
            <Row
              key={app.id}
              app={app}
              index={index}
              onOpen={onOpen}
              onVouch={onVouch}
              vouched={vouchedIds.has(app.id)}
            />
          ))}
        </div>
      )}

      {clones.length > 0 ? (
        <p className="mt-6 flex items-center gap-1.5 text-[11.5px] text-stone-soft">
          <Icons.Layers size={12} strokeWidth={STROKE} absoluteStrokeWidth />
          {clones.length} straight copies are folded into the clone pile so they don&apos;t bury the good stuff.
        </p>
      ) : null}

      <p className="mt-4 font-mono text-[10px] tabular text-stone-soft">
        {wave.subject} launched 4 Dec 2026 · {wave.apps.length} builds tracked
      </p>
    </div>
  );
}
