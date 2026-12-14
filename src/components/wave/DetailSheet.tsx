"use client";

import { motion } from "framer-motion";
import { Drawer } from "vaul";
import { toast } from "sonner";
import { useState } from "react";
import {
  BADGE_TINT,
  BRANCH_TINT,
  BadgeGlyph,
  BranchGlyph,
  Icons,
  STROKE,
  STATUS_TINT,
  tint,
} from "@/components/icons";
import { BadgeChip, Button, Favicon, Sheet, StatusPill, TimePill, VouchButton, spring } from "@/components/ui";
import { useMediaQuery } from "@/components/useMediaQuery";
import { BRANCHES, type AppEntry, type BranchKey, type Wave } from "@/lib/types";
import { BADGE_COPY, STATUS_COPY, agoLabel, formatViews, laterLabel, uptimeLabel } from "@/lib/format";
import { site } from "@/config/site";

function Trail({ app, wave }: { app: AppEntry; wave: Wave }) {
  const branch = app.branch === "original" ? null : (app.branch as BranchKey);
  const t = branch ? tint[BRANCH_TINT[branch]] : tint.gold;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF1D8] px-2 py-[3px] text-[10.5px] font-semibold text-[#8D6A12] shadow-[inset_0_0_0_1px_rgba(141,106,18,0.16)]">
        <Icons.Crown size={10} strokeWidth={STROKE} absoluteStrokeWidth />
        {wave.subject}
      </span>
      {branch ? (
        <>
          <Icons.ChevronRight size={11} strokeWidth={STROKE} absoluteStrokeWidth className="text-stone-soft" />
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[10.5px] font-semibold"
            style={{ color: t.ink, background: t.soft, boxShadow: `inset 0 0 0 1px ${t.ring}` }}
          >
            <BranchGlyph branch={branch} size={10} />
            {BRANCHES[branch].label}
          </span>
          <Icons.ChevronRight size={11} strokeWidth={STROKE} absoluteStrokeWidth className="text-stone-soft" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F1EE] px-2 py-[3px] text-[10.5px] font-semibold text-[#3D3C37]">
            This Twist
            {app.hoursAfter != null ? (
              <span className="font-mono text-[9.5px] font-medium tabular text-stone">{laterLabel(app.hoursAfter)}</span>
            ) : null}
          </span>
        </>
      ) : null}
    </div>
  );
}

function HealthStrip({ app }: { app: AppEntry }) {
  const ticks = app.health.slice(-24);
  const placeholders = Math.max(0, 24 - ticks.length);
  const uptime = uptimeLabel(ticks);
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-soft">Is it alive?</span>
        <span className="font-mono text-[10px] tabular text-stone-soft">
          {app.lastCheckedAt ? `checked ${agoLabel(app.lastCheckedAt)}` : "no checks yet"}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-[3px]">
        {Array.from({ length: placeholders }).map((_, index) => (
          <span key={`p-${index}`} className="h-[18px] flex-1 rounded-[3px] bg-[#EFEEE9]" />
        ))}
        {ticks.map((tick, index) => (
          <motion.span
            key={`${tick.at}-${index}`}
            initial={{ opacity: 0, scaleY: 0.6 }}
            animate={{ opacity: 1, scaleY: 1 }}
            transition={{ duration: 0.2, delay: index * 0.006 }}
            className="h-[18px] flex-1 rounded-[3px]"
            style={{
              background: tick.ok ? (tick.ms != null && tick.ms >= 1500 ? "#E8B44A" : "#3FBF94") : "#E6A9A3",
            }}
            title={`${tick.ok ? "Online" : "Offline"} · ${new Date(tick.at).toLocaleTimeString()}`}
          />
        ))}
      </div>
      <p className="mt-2 text-[12px] text-[#4A4943]">
        {uptime ?? "First check is on its way"}
        {uptime ? ` · checked ${agoLabel(app.lastCheckedAt)}` : ""}
      </p>
    </div>
  );
}

function DetailBody({
  app,
  wave,
  onClose,
  onVouch,
  vouched,
}: {
  app: AppEntry;
  wave: Wave;
  onClose: () => void;
  onVouch: (id: string) => boolean;
  vouched: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const views = formatViews(app.views);
  const deepLink = `${site.url}/wave/${wave.slug}?app=${app.id}`;
  const shareText = `${app.name}: ${app.twist}${app.creatorHandle ? ` by @${app.creatorHandle}` : ""}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(deepLink);
      setCopied(true);
      toast("Link copied", { icon: <Icons.Share2 size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("Couldn't copy the link", { icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    }
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-[rgba(0,0,0,0.06)] p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)]">
            <Favicon url={app.url} name={app.name} size={26} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-extrabold leading-tight tracking-[-0.03em]">{app.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <StatusPill status={app.status} compact />
              <TimePill hours={app.hoursAfter} />
              {views ? <span className="font-mono text-[10px] tabular text-stone-soft">{views}</span> : null}
            </div>
          </div>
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

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <BadgeChip badge={app.badge} />
          <span className="text-[11px] text-stone-soft">{STATUS_COPY[app.status].detail}</span>
        </div>

        <p className="mt-3 text-[15px] font-semibold leading-[1.45] tracking-[-0.015em]">{app.twist}</p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-soft">
            <Icons.GitBranch size={11} strokeWidth={STROKE} absoluteStrokeWidth />
            Where it started
          </div>
          <Trail app={app} wave={wave} />
        </div>

        <div className="mt-4 flex items-center gap-2">
          <a
            href={app.url}
            target="_blank"
            rel="noreferrer noopener"
            className="press inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3.5 py-2.5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(20,20,19,0.2),0_10px_22px_-12px_rgba(20,20,19,0.5)]"
          >
            Try It Live
            <Icons.ArrowUpRight size={14} strokeWidth={STROKE} absoluteStrokeWidth />
          </a>
          {app.postUrl ? (
            <a
              href={app.postUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="press inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 text-[13px] font-semibold text-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07),0_1px_2px_rgba(20,20,19,0.05)]"
            >
              Original X Post
              <Icons.ExternalLink size={13} strokeWidth={STROKE} absoluteStrokeWidth />
            </a>
          ) : app.creatorHandle ? (
            <a
              href={`https://x.com/${app.creatorHandle}`}
              target="_blank"
              rel="noreferrer noopener"
              className="press inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 text-[13px] font-semibold text-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07),0_1px_2px_rgba(20,20,19,0.05)]"
            >
              Creator on X
              <Icons.ExternalLink size={13} strokeWidth={STROKE} absoluteStrokeWidth />
            </a>
          ) : null}
        </div>

        <div className="mt-5 rounded-[14px] bg-white p-3 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
          <HealthStrip app={app} />
        </div>

        {app.creatorHandle ? (
          <a
            href={`https://x.com/${app.creatorHandle}`}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 flex items-center gap-3 rounded-[14px] bg-white p-3 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] transition-colors hover:bg-[#FCFBF8]"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#141413] text-[13px] font-bold text-white">
              {app.creatorHandle.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-[12px] font-medium">@{app.creatorHandle}</span>
              <span className="block text-[11px] text-stone-soft">
                {app.badge === "original" ? "Started the whole thing" : "Built this twist"}
              </span>
            </span>
            <Icons.ArrowUpRight size={14} strokeWidth={STROKE} absoluteStrokeWidth className="text-stone-soft" />
          </a>
        ) : null}

        {app.notes ? (
          <p className="mt-3 rounded-[12px] bg-[#F6F5F1] p-3 text-[12px] leading-relaxed text-[#4A4943]">{app.notes}</p>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <VouchButton count={app.vouches} active={vouched} onVouch={() => onVouch(app.id)} size="md" />
          <Button onClick={copyLink} variant="quiet" className="flex-1">
            <Icons.Share2 size={13} strokeWidth={STROKE} absoluteStrokeWidth />
            {copied ? "Copied" : "Share This Find"}
          </Button>
          <a
            href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(deepLink)}`}
            target="_blank"
            rel="noreferrer noopener"
            className="press inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12px] font-semibold text-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)]"
          >
            Share on X
          </a>
        </div>

        {app.sourceUrl ? (
          <p className="mt-4 font-mono text-[10px] leading-relaxed text-stone-soft">
            Facts from{" "}
            <a className="underline decoration-[rgba(0,0,0,0.2)] underline-offset-2" href={app.sourceUrl} target="_blank" rel="noreferrer noopener">
              {new URL(app.sourceUrl).hostname}
            </a>
            {app.lastCheckedAt ? ` Checked ${agoLabel(app.lastCheckedAt)}.` : ""}
          </p>
        ) : null}
      </div>
    </>
  );
}

export function DetailSheet({
  app,
  wave,
  onClose,
  onVouch,
  vouched,
}: {
  app: AppEntry | null;
  wave: Wave;
  onClose: () => void;
  onVouch: (id: string) => boolean;
  vouchedIds: Set<string>;
  vouched: boolean;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <Sheet open={!!app} onClose={onClose} label={app ? `${app.name} details` : "Details"}>
        {app ? (
          <DetailBody app={app} wave={wave} onClose={onClose} onVouch={onVouch} vouched={vouched} />
        ) : null}
      </Sheet>
    );
  }

  return (
    <Drawer.Root open={!!app} onOpenChange={(open) => !open && onClose()} shouldScaleBackground>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-[rgba(20,20,19,0.22)] backdrop-blur-[2px]" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-[22px] bg-canvas outline-none">
          <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-[rgba(0,0,0,0.16)]" />
          {app ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <DetailBody app={app} wave={wave} onClose={onClose} onVouch={onVouch} vouched={vouched} />
            </div>
          ) : null}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export { spring };
