"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BRANCH_TINT, BranchGlyph, Icons, STROKE, tint } from "@/components/icons";
import { BadgeChip } from "@/components/ui";
import { BRANCHES, type BranchKey, type CuratorBadge, type Submission } from "@/lib/types";
import { site } from "@/config/site";

type WaveSummary = { slug: string; number: number; subject: string; count: number; online: number };
type Draft = { url: string; name: string; twist: string; ok: boolean; branch: BranchKey; badge: CuratorBadge };

const BADGES: CuratorBadge[] = ["worth-trying", "hidden-gem", "straight-copy"];
const BADGE_LABEL: Record<string, string> = {
  "worth-trying": "Worth Trying",
  "hidden-gem": "Hidden Gem",
  "straight-copy": "Straight Copy",
};

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-stone">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-[10px] bg-white px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
      />
    </label>
  );
}

function BadgePicker({ value, onChange }: { value: CuratorBadge; onChange: (badge: CuratorBadge) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {BADGES.map((badge) => (
        <button key={badge} type="button" onClick={() => onChange(badge)} className="press" aria-pressed={value === badge}>
          <span style={{ opacity: value === badge ? 1 : 0.5 }}>
            <BadgeChip badge={badge} />
          </span>
        </button>
      ))}
    </div>
  );
}

function BranchPicker({ value, onChange }: { value: BranchKey; onChange: (branch: BranchKey) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {(Object.keys(BRANCHES) as BranchKey[]).map((key) => {
        const t = tint[BRANCH_TINT[key]];
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className="press inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold"
            style={{
              color: active ? t.ink : "#6E6C65",
              background: active ? t.soft : "#F6F5F1",
              boxShadow: `inset 0 0 0 1px ${active ? t.ring : "rgba(0,0,0,0.06)"}`,
            }}
          >
            <BranchGlyph branch={key} size={11} />
            {BRANCHES[key].label}
          </button>
        );
      })}
    </div>
  );
}

export function AdminClient({ submissions, waves }: { submissions: Submission[]; waves: WaveSummary[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<"review" | "bulk" | "wave" | "health">("review");
  const [waveSlug, setWaveSlug] = useState(waves[0]?.slug ?? "twostrangers");
  const [twists, setTwists] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rawLinks, setRawLinks] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [grabbing, setGrabbing] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [newWave, setNewWave] = useState({
    subject: "",
    slug: "",
    title: "",
    blurb: "",
    originalName: "",
    originalUrl: "",
    originalHandle: "",
    originalViews: "",
  });
  const [creating, setCreating] = useState(false);
  const [pinging, setPinging] = useState(false);

  async function review(id: string, action: "approve" | "reject", badge?: CuratorBadge) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, id, badge, twist: twists[id] }),
      });
      if (!res.ok) throw new Error("failed");
      toast(action === "approve" ? "Published to the map" : "Sent back", {
        icon: <Icons.Check size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
      router.refresh();
    } catch {
      toast("That didn't work", { icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    } finally {
      setBusyId(null);
    }
  }

  async function grab() {
    const urls = rawLinks.split("\n").map((line) => line.trim()).filter(Boolean);
    if (urls.length === 0) return;
    setGrabbing(true);
    try {
      const res = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      const data = (await res.json()) as { drafts?: Omit<Draft, "branch" | "badge">[] };
      setDrafts(
        (data.drafts ?? []).map((draft) => ({
          ...draft,
          branch: "vibe" as BranchKey,
          badge: "worth-trying" as CuratorBadge,
        })),
      );
      toast(`${data.drafts?.length ?? 0} links read`, {
        icon: <Icons.Check size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
    } catch {
      toast("Couldn't read those links", { icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    } finally {
      setGrabbing(false);
    }
  }

  async function publish() {
    const items = drafts.filter((draft) => draft.name.trim());
    if (items.length === 0) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/apps", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ waveSlug, items }),
      });
      if (!res.ok) throw new Error("failed");
      toast(`${items.length} added to the wave`, {
        icon: <Icons.Check size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
      setDrafts([]);
      setRawLinks("");
      router.refresh();
    } catch {
      toast("Publishing failed", { icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    } finally {
      setPublishing(false);
    }
  }

  async function createWave() {
    setCreating(true);
    try {
      const res = await fetch("/api/admin/waves", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...newWave,
          originalViews: newWave.originalViews ? Number(newWave.originalViews) : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; slug?: string };
      if (!res.ok || !data.ok) {
        toast(data.error === "slug_taken" ? "That slug is taken" : "Couldn't create the wave", {
          icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
        });
        return;
      }
      toast("Wave created", { icon: <Icons.Check size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
      setNewWave({ subject: "", slug: "", title: "", blurb: "", originalName: "", originalUrl: "", originalHandle: "", originalViews: "" });
      router.refresh();
    } catch {
      toast("Couldn't create the wave", { icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    } finally {
      setCreating(false);
    }
  }

  async function ping() {
    setPinging(true);
    try {
      const res = await fetch("/api/admin/ping", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ waveSlug }),
      });
      const data = (await res.json()) as { ok?: boolean; online?: number; slow?: number; offline?: number };
      if (!res.ok || !data.ok) throw new Error("failed");
      toast(`Online ${data.online} · Slow ${data.slow} · Offline ${data.offline}`, {
        icon: <Icons.Check size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
      router.refresh();
    } catch {
      toast("The check didn't finish", { icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
    } finally {
      setPinging(false);
    }
  }

  const TABS = [
    { key: "review" as const, label: `Review (${submissions.length})` },
    { key: "bulk" as const, label: "Bulk paste" },
    { key: "wave" as const, label: "New wave" },
    { key: "health" as const, label: "Health" },
  ];

  return (
    <main className="mx-auto w-full max-w-[760px] px-3 pb-16 pt-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[16px] font-extrabold tracking-[-0.03em]">{site.name} admin</h1>
          <p className="mt-0.5 text-[11.5px] text-stone">Curation, importer and waves.</p>
        </div>
        <div className="flex items-center gap-1.5">
          <a href="/" className="press rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)]">
            View map
          </a>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/admin/logout", { method: "POST" });
              router.refresh();
            }}
            className="press rounded-full bg-[#F2F1EE] px-3 py-1.5 text-[12px] font-semibold text-stone"
          >
            Lock
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`press rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
              tab === item.key
                ? "bg-ink text-white shadow-[0_1px_2px_rgba(20,20,19,0.2)]"
                : "bg-white text-stone shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)]"
            }`}
          >
            {item.label}
          </button>
        ))}
        <select
          value={waveSlug}
          onChange={(event) => setWaveSlug(event.target.value)}
          className="ml-auto rounded-full bg-white px-2.5 py-1 text-[11.5px] font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)] outline-none"
          aria-label="Wave"
        >
          {waves.map((wave) => (
            <option key={wave.slug} value={wave.slug}>
              Wave {String(wave.number).padStart(2, "0")} - {wave.subject}
            </option>
          ))}
        </select>
      </div>

      {tab === "review" ? (
        <div className="mt-3 space-y-2">
          {submissions.length === 0 ? (
            <div className="card-tile rounded-[16px] p-4 text-[12.5px] text-stone">
              The queue is empty. New submissions land here before they touch the map.
            </div>
          ) : null}
          {submissions.map((submission) => (
            <div key={submission.id} className="card-tile rounded-[16px] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-bold tracking-[-0.02em]">{submission.name}</span>
                <a
                  href={submission.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 font-mono text-[10.5px] text-stone underline decoration-[rgba(0,0,0,0.15)] underline-offset-2"
                >
                  {submission.url.replace(/^https?:\/\//, "").slice(0, 40)}
                  <Icons.ExternalLink size={10} strokeWidth={STROKE} absoluteStrokeWidth />
                </a>
                <span className="ml-auto font-mono text-[10px] text-stone-soft">
                  {new Date(submission.submittedAt).toLocaleString()}
                </span>
              </div>

              <div className="mt-2">
                <Field
                  label="The twist"
                  value={twists[submission.id] ?? submission.twist}
                  onChange={(value) => setTwists((prev) => ({ ...prev, [submission.id]: value }))}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-stone">What they changed</span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold"
                  style={{
                    color: tint[BRANCH_TINT[submission.branch]].ink,
                    background: tint[BRANCH_TINT[submission.branch]].soft,
                    boxShadow: `inset 0 0 0 1px ${tint[BRANCH_TINT[submission.branch]].ring}`,
                  }}
                >
                  <BranchGlyph branch={submission.branch} size={10} />
                  {BRANCHES[submission.branch].label}
                </span>
                {submission.creatorHandle ? (
                  <span className="font-mono text-[10.5px] text-stone">@{submission.creatorHandle}</span>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {BADGES.map((badge) => (
                    <button
                      key={badge}
                      type="button"
                      disabled={busyId === submission.id}
                      onClick={() => void review(submission.id, "approve", badge)}
                      className="press rounded-full bg-white px-2 py-1 text-[11px] font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)] disabled:opacity-50"
                    >
                      {BADGE_LABEL[badge]}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busyId === submission.id}
                  onClick={() => void review(submission.id, "reject")}
                  className="press rounded-full bg-[#F2F1EE] px-2.5 py-1 text-[11px] font-semibold text-stone disabled:opacity-50"
                >
                  Not this one
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "bulk" ? (
        <div className="mt-3 space-y-2">
          <div className="card-tile rounded-[16px] p-3">
            <p className="text-[12px] text-stone">
              Paste up to 50 links, one per line. Grab Details reads each title and description.
            </p>
            <textarea
              value={rawLinks}
              onChange={(event) => setRawLinks(event.target.value)}
              rows={6}
              placeholder={"https://halfandhalf.art\nhttps://x.com/ashwathama/status/..."}
              className="mt-2 w-full resize-y rounded-[10px] bg-white px-3 py-2 font-mono text-[11.5px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none"
            />
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void grab()}
                disabled={grabbing}
                className="press rounded-full bg-ink px-3.5 py-2 text-[12.5px] font-semibold text-white disabled:opacity-60"
              >
                {grabbing ? "Reading" : "Grab Details"}
              </button>
              {drafts.length > 0 ? (
                <button
                  type="button"
                  onClick={() => void publish()}
                  disabled={publishing}
                  className="press rounded-full bg-white px-3.5 py-2 text-[12.5px] font-semibold shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)] disabled:opacity-60"
                >
                  {publishing ? "Publishing" : `Publish ${drafts.filter((d) => d.name).length}`}
                </button>
              ) : null}
            </div>
          </div>

          {drafts.map((draft, index) => (
            <div key={`${draft.url}-${index}`} className="card-tile rounded-[16px] p-3">
              <div className="flex items-center gap-2">
                <span className="truncate font-mono text-[10.5px] text-stone">{draft.url}</span>
                <span
                  className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    draft.ok ? "bg-[#E4F5EE] text-[#0A7D5A]" : "bg-[#FBE9E7] text-[#B23B32]"
                  }`}
                >
                  {draft.ok ? "read" : "no reply"}
                </span>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <Field
                  label="Name"
                  value={draft.name}
                  onChange={(value) => setDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, name: value } : item)))}
                />
                <Field
                  label="The twist"
                  value={draft.twist}
                  onChange={(value) => setDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, twist: value } : item)))}
                />
              </div>
              <div className="mt-2 space-y-2">
                <BranchPicker
                  value={draft.branch}
                  onChange={(branch) => setDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, branch } : item)))}
                />
                <BadgePicker
                  value={draft.badge}
                  onChange={(badge) => setDrafts((prev) => prev.map((item, i) => (i === index ? { ...item, badge } : item)))}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "wave" ? (
        <div className="card-tile mt-3 rounded-[16px] p-3">
          <p className="text-[12px] text-stone">
            Wave {String((waves[waves.length - 1]?.number ?? 1) + 1).padStart(2, "0")} starts here. Everything else can be
            added from the importer afterwards.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <Field label="Original app name" value={newWave.subject} onChange={(value) => setNewWave((prev) => ({ ...prev, subject: value }))} placeholder="TwoStrangers" />
            <Field label="Slug" value={newWave.slug} onChange={(value) => setNewWave((prev) => ({ ...prev, slug: value }))} placeholder="twostrangers" />
            <Field label="Wave title" value={newWave.title} onChange={(value) => setNewWave((prev) => ({ ...prev, title: value }))} placeholder="The TwoStrangers Wave" />
            <Field label="Original link" value={newWave.originalUrl} onChange={(value) => setNewWave((prev) => ({ ...prev, originalUrl: value }))} placeholder="https://" />
            <Field label="Creator handle" value={newWave.originalHandle} onChange={(value) => setNewWave((prev) => ({ ...prev, originalHandle: value }))} placeholder="imadvay" />
            <Field label="Views on launch post" value={newWave.originalViews} onChange={(value) => setNewWave((prev) => ({ ...prev, originalViews: value }))} placeholder="267300000" />
          </div>
          <div className="mt-2">
            <Field label="One line about the wave" value={newWave.blurb} onChange={(value) => setNewWave((prev) => ({ ...prev, blurb: value }))} placeholder="A stranger, a text box, and 267M views." />
          </div>
          <button
            type="button"
            onClick={() => void createWave()}
            disabled={creating || !newWave.subject || !newWave.originalUrl}
            className="press mt-2 rounded-full bg-ink px-3.5 py-2 text-[12.5px] font-semibold text-white disabled:opacity-50"
          >
            {creating ? "Creating" : "Create wave"}
          </button>
        </div>
      ) : null}

      {tab === "health" ? (
        <div className="mt-3 space-y-2">
          <div className="card-tile rounded-[16px] p-3">
            <p className="text-[12px] text-stone">
              The live check runs every 30 minutes from /api/cron/check-alive. Run it by hand any time.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {waves.map((wave) => (
                <span
                  key={wave.slug}
                  className="rounded-full bg-white px-2.5 py-1 font-mono text-[10.5px] tabular shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)]"
                >
                  {wave.subject}: {wave.count} tracked, {wave.online} online
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void ping()}
              disabled={pinging}
              className="press mt-2 rounded-full bg-ink px-3.5 py-2 text-[12.5px] font-semibold text-white disabled:opacity-60"
            >
              {pinging ? "Checking every link" : "Check now"}
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}
