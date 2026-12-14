"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";
import { BRANCH_TINT, BranchGlyph, Icons, STROKE, tint } from "@/components/icons";
import { Favicon, spring } from "@/components/ui";
import { BRANCHES, type BranchKey } from "@/lib/types";
import { site } from "@/config/site";

const EMPTY = { url: "", postUrl: "", name: "", creatorHandle: "", branch: "vibe" as BranchKey, twist: "" };

export function SubmitDialog({
  open,
  onClose,
  waveSlug,
}: {
  open: boolean;
  onClose: () => void;
  waveSlug: string;
}) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [fetching, setFetching] = useState(false);

  function update<K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function grabDetails() {
    if (!form.url) return;
    setFetching(true);
    try {
      const res = await fetch(`/api/site-meta?url=${encodeURIComponent(form.url)}`);
      const data = (await res.json()) as { title?: string; description?: string };
      if (data.title && !form.name) update("name", data.title.slice(0, 48));
      if (data.description && !form.twist) update("twist", data.description.slice(0, 90));
    } catch {
      // silent: the fields stay editable
    } finally {
      setFetching(false);
    }
  }

  async function submit() {
    if (!form.url || !form.name || !form.twist) {
      toast("A link, a name and one sentence is all it needs", {
        icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, waveSlug }),
      });
      if (!res.ok) throw new Error("failed");
      toast("Sent for review. Thank you", { icon: <Icons.Check size={14} strokeWidth={STROKE} absoluteStrokeWidth /> });
      setForm(EMPTY);
      onClose();
    } catch {
      toast("That didn't send. Try once more", {
        icon: <Icons.X size={14} strokeWidth={STROKE} absoluteStrokeWidth />,
      });
    } finally {
      setBusy(false);
    }
  }

  const tone = tint[BRANCH_TINT[form.branch]];

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 py-8 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <div className="absolute inset-0 bg-[rgba(20,20,19,0.22)] backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={spring}
            role="dialog"
            aria-label="Add one"
            className="card-tile relative z-10 w-full max-w-[520px] overflow-hidden rounded-[20px]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[rgba(0,0,0,0.06)] p-4">
              <div>
                <h2 className="text-[15px] font-extrabold tracking-[-0.03em]">Add one</h2>
                <p className="mt-1 text-[12px] text-stone">30 seconds. It goes to review before it hits the map.</p>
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

            <div className="space-y-2.5 p-4">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-stone">The app link</span>
                <div className="flex gap-1.5">
                  <input
                    value={form.url}
                    onChange={(event) => update("url", event.target.value)}
                    onBlur={grabDetails}
                    placeholder="https://"
                    className="w-full rounded-[10px] bg-white px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
                  />
                  <button
                    type="button"
                    onClick={grabDetails}
                    className="press shrink-0 rounded-[10px] bg-[#F2F1EE] px-2.5 text-[11.5px] font-semibold text-ink"
                  >
                    {fetching ? "Reading" : "Grab details"}
                  </button>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-stone">Name</span>
                  <input
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    placeholder="Half and Half"
                    className="w-full rounded-[10px] bg-white px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-stone">Their X handle</span>
                  <input
                    value={form.creatorHandle}
                    onChange={(event) => update("creatorHandle", event.target.value.replace(/^@/, ""))}
                    placeholder="optional"
                    className="w-full rounded-[10px] bg-white px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-stone">The X post</span>
                <input
                  value={form.postUrl}
                  onChange={(event) => update("postUrl", event.target.value)}
                  placeholder="optional, helps credit the creator"
                  className="w-full rounded-[10px] bg-white px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
                />
              </label>

              <div>
                <span className="mb-1 block text-[11px] font-semibold text-stone">What they changed</span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(BRANCHES) as BranchKey[]).map((key) => {
                    const t = tint[BRANCH_TINT[key]];
                    const active = form.branch === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => update("branch", key)}
                        className="press inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold"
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
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-stone">The twist, in one sentence</span>
                <textarea
                  value={form.twist}
                  onChange={(event) => update("twist", event.target.value.slice(0, 120))}
                  rows={2}
                  placeholder="Draw half a picture while a stranger draws the other half"
                  className="w-full resize-none rounded-[10px] bg-white px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)] outline-none focus:shadow-[inset_0_0_0_1.5px_rgba(20,20,19,0.4)]"
                />
                <span className="mt-0.5 block text-right font-mono text-[9.5px] tabular text-stone-soft">
                  {form.twist.length}/120
                </span>
              </label>

              <div className="rounded-[12px] bg-white p-2.5 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
                <div className="flex items-center gap-2">
                  {form.url ? <Favicon url={form.url} name={form.name || "?"} size={20} /> : null}
                  <span className="truncate text-[12.5px] font-bold tracking-[-0.01em]">
                    {form.name || "Live preview"}
                  </span>
                  <span
                    className="ml-auto inline-flex items-center gap-1 rounded-full px-1.5 py-[2px] text-[10px] font-semibold"
                    style={{ color: tone.ink, background: tone.soft, boxShadow: `inset 0 0 0 1px ${tone.ring}` }}
                  >
                    <BranchGlyph branch={form.branch} size={9} />
                    {BRANCHES[form.branch].label}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11.5px] text-[#4A4943]">
                  {form.twist || "The one-line twist shows up here as you type."}
                </p>
              </div>

              <button
                type="button"
                onClick={submit}
                disabled={busy}
                className="press w-full rounded-full bg-ink py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
              >
                {busy ? "Sending" : "Send it in"}
              </button>
              <p className="text-center font-mono text-[9.5px] text-stone-soft">
                Reviewed by hand. No spam, no dead links. {site.name}
              </p>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
