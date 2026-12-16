"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Icons, STROKE } from "@/components/icons";
import { Header, type ViewMode } from "@/components/wave/Header";
import { FilterBar, type FilterKey } from "@/components/wave/FilterBar";
import { MapView, type MapHandlers } from "@/components/wave/MapView";
import { ListView } from "@/components/wave/ListView";
import { DetailSheet } from "@/components/wave/DetailSheet";
import { CloneDrawer } from "@/components/wave/CloneDrawer";
import { Poster } from "@/components/wave/Poster";
import { SubmitDialog } from "@/components/wave/SubmitDialog";
import { site } from "@/config/site";
import type { AppEntry, BranchKey, Wave } from "@/lib/types";
import { formatViews } from "@/lib/format";

const VOUCH_KEY = "spinoff:vouched";

export function WaveClient({
  wave,
  waves,
}: {
  wave: Wave;
  waves: { slug: string; number: number; subject: string }[];
}) {
  const router = useRouter();
  const [view, setView] = useState<ViewMode>("map");
  const [viewTouched, setViewTouched] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [clonesOpen, setClonesOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [vouched, setVouched] = useState<Set<string>>(new Set());
  const [delta, setDelta] = useState<Record<string, number>>({});
  const [remoteCounts, setRemoteCounts] = useState<Record<string, number>>({});

  // Phones land on the list: it is the readable one at that width.
  useEffect(() => {
    if (!viewTouched && window.matchMedia("(max-width: 767px)").matches) setView("list");
  }, [viewTouched]);

  // Counts come from the route handler after paint: the Durable Object binding
  // is reliable there, and a wrong number is worse than one that settles late.
  useEffect(() => {
    let alive = true;
    fetch(`/api/vouches?slug=${encodeURIComponent(wave.slug)}`)
      .then((res) => res.json())
      .then((data: { counts?: Record<string, number> }) => {
        if (!alive || !data.counts) return;
        setRemoteCounts(data.counts);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [wave.slug]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(VOUCH_KEY);
      if (raw) setVouched(new Set(JSON.parse(raw) as string[]));
    } catch {
      // no saved vouches, nothing to restore
    }
  }, []);

  // Deep links: /wave/twostrangers?app=halfandhalf
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("app");
    if (param && (wave.apps.some((app) => app.id === param) || wave.original.id === param)) {
      setSelectedId(param);
    }
  }, [wave]);

  const apps = useMemo(
    () =>
      wave.apps.map((app) => {
        const base = remoteCounts[app.id] ?? app.vouches;
        return { ...app, vouches: delta[app.id] ? base + delta[app.id]! : base };
      }),
    [wave.apps, delta, remoteCounts],
  );

  const matches = useCallback(
    (app: AppEntry) => {
      if (filter === "worth" && app.badge !== "worth-trying" && app.badge !== "original") return false;
      if (filter === "gems" && app.badge !== "hidden-gem") return false;
      if (filter === "online" && app.status !== "online" && app.status !== "slow") return false;
      if (query.trim()) {
        const needle = query.trim().toLowerCase();
        const haystack = `${app.name} ${app.twist} ${app.creatorHandle ?? ""}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    },
    [filter, query],
  );

  const visible = useMemo(() => apps.filter(matches), [apps, matches]);

  const activePath = useMemo(() => {
    if (!hoveredId) return new Set<string>();
    if (hoveredId === "clones") return new Set(["root", "clones"]);
    if (hoveredId === wave.original.id) return new Set(["root"]);
    const app = apps.find((item) => item.id === hoveredId);
    if (!app || app.branch === "original") return new Set(["root", hoveredId]);
    return new Set(["root", `branch:${app.branch}`, hoveredId]);
  }, [hoveredId, apps, wave.original.id]);

  const dimmedIds = useMemo(() => {
    const dimmed = new Set<string>();
    for (const app of apps) {
      if (!matches(app)) dimmed.add(app.id);
      if (hoveredId && !activePath.has(app.id)) dimmed.add(app.id);
    }
    if (hoveredId && !activePath.has(wave.original.id)) dimmed.add(wave.original.id);
    return dimmed;
  }, [apps, matches, hoveredId, activePath, wave.original.id]);

  const onVouch = useCallback(
    (id: string): boolean => {
      if (vouched.has(id)) {
        toast("One vouch per browser, and you already gave this one", {
          icon: <Icons.Flame size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
        });
        return false;
      }
      const next = new Set(vouched).add(id);
      setVouched(next);
      setDelta((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
      try {
        window.localStorage.setItem(VOUCH_KEY, JSON.stringify([...next]));
      } catch {
        // private mode: the vouch still counts for this session
      }
      void fetch("/api/vouch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: wave.slug, appId: id }),
      })
        .then((res) => res.json())
        .then((data: { ok?: boolean; count?: number }) => {
          if (data.ok && typeof data.count === "number") {
            setRemoteCounts((prev) => ({ ...prev, [id]: data.count! - (delta[id] ?? 0) }));
          }
        })
        .catch(() => undefined);
      toast("Vouched. Good taste", {
        icon: <Icons.Flame size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
      return true;
    },
    [vouched, wave.slug],
  );

  const onOpen = useCallback((id: string) => setSelectedId(id), []);

  const handlers: MapHandlers = useMemo(
    () => ({
      onOpen,
      onHover: setHoveredId,
      onOpenClones: () => setClonesOpen(true),
      onVouch,
      vouchedIds: vouched,
      dimmedIds,
      activePath,
      hoveredId,
    }),
    [onOpen, onVouch, vouched, dimmedIds, activePath, hoveredId],
  );

  const selected = useMemo(
    () => (selectedId === wave.original.id ? wave.original : apps.find((app) => app.id === selectedId) ?? null),
    [selectedId, apps, wave.original.id],
  );

  const clones = useMemo(() => apps.filter((app) => app.badge === "straight-copy"), [apps]);
  const onlineCount = useMemo(() => apps.filter((app) => app.status === "online").length, [apps]);

  function switchWave(slug: string) {
    router.push(slug === waves[0]?.slug ? "/" : `/wave/${slug}`);
  }

  return (
    <div className="relative min-h-dvh">
      <div className="pointer-events-none fixed inset-0 micro-dots" aria-hidden />

      <Header
        waves={waves}
        wave={wave}
        view={view}
        onView={(next) => {
          setViewTouched(true);
          setView(next);
        }}
        onSaveImage={() => setPosterOpen(true)}
        onAddOne={() => setSubmitOpen(true)}
        onSwitchWave={switchWave}
      />

      <main className="relative">
        <section className="mx-auto w-full max-w-[820px] px-4 pb-2 pt-[86px] text-center sm:pt-[96px]">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone-soft">
            Wave {String(wave.number).padStart(2, "0")} · {wave.subject}
          </p>
          <h1 className="mx-auto mt-2 max-w-[620px] text-[clamp(22px,4.6vw,34px)] font-extrabold leading-[1.08] tracking-[-0.035em]">
            {site.tagline}
          </h1>
          <p className="mx-auto mt-2 max-w-[520px] text-[13px] leading-relaxed text-stone sm:text-[13.5px]">
            {site.subline}
          </p>
          <p className="mt-2 font-mono text-[10px] tabular text-stone-soft">
            {apps.length} builds tracked · {onlineCount} online right now
            {wave.original.views ? ` · ${formatViews(wave.original.views)} on the launch post` : ""}
          </p>
        </section>

        {view === "map" ? (
          <div className="relative h-[calc(100dvh-214px)] min-h-[520px] w-full">
            <MapView wave={{ ...wave, apps }} handlers={handlers} />
          </div>
        ) : (
          <ListView wave={wave} apps={visible} onOpen={onOpen} onVouch={onVouch} vouchedIds={vouched} />
        )}
      </main>

      <FilterBar
        filter={filter}
        onFilter={setFilter}
        query={query}
        onQuery={setQuery}
        shown={visible.length}
        total={apps.length}
      />

      <DetailSheet
        app={selected}
        wave={wave}
        onClose={() => setSelectedId(null)}
        onVouch={onVouch}
        vouchedIds={vouched}
        vouched={!!selected && vouched.has(selected.id)}
      />

      <CloneDrawer
        open={clonesOpen}
        clones={clones}
        onClose={() => setClonesOpen(false)}
        onOpenApp={(id) => {
          setClonesOpen(false);
          setSelectedId(id);
        }}
      />

      <Poster open={posterOpen} wave={{ ...wave, apps }} apps={apps} onClose={() => setPosterOpen(false)} />
      <SubmitDialog open={submitOpen} onClose={() => setSubmitOpen(false)} waveSlug={wave.slug} />
    </div>
  );
}

export type { BranchKey };
