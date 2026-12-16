"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Flame, WifiOff } from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { BADGE_TINT, BadgeGlyph, STATUS_TINT, STROKE, tint, type TintKey } from "@/components/icons";
import { BADGE_COPY, STATUS_COPY, laterLabel } from "@/lib/format";
import type { CuratorBadge, LiveStatus } from "@/lib/types";
import { Icons } from "@/components/icons";

export const spring = { type: "spring", stiffness: 500, damping: 35, mass: 0.8 } as const;
export const softSpring = { type: "spring", stiffness: 380, damping: 34, mass: 0.9 } as const;
export const EASE = [0.22, 1, 0.36, 1] as const;

export function IconSlot({
  tone,
  children,
  size = 26,
  radius = 8,
}: {
  tone: TintKey;
  children: ReactNode;
  size?: number;
  radius?: number;
}) {
  const t = tint[tone];
  return (
    <span
      className="grid shrink-0 place-items-center transition-colors duration-200"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: t.soft,
        color: t.ink,
        boxShadow: `inset 0 0 0 1px ${t.ring}`,
      }}
    >
      {children}
    </span>
  );
}

export function StatusDot({ status, size = 7 }: { status: LiveStatus; size?: number }) {
  const reduce = useReducedMotion();
  const t = tint[STATUS_TINT[status]];
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      {status === "online" && !reduce ? (
        <motion.span
          className="absolute rounded-full"
          style={{ width: size, height: size, background: t.ink }}
          animate={{ scale: [1, 2.8], opacity: [0.4, 0] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: "easeOut" }}
        />
      ) : null}
      <span className="relative rounded-full" style={{ width: size, height: size, background: t.ink }} />
    </span>
  );
}

export function StatusPill({ status, compact = false }: { status: LiveStatus; compact?: boolean }) {
  const t = tint[STATUS_TINT[status]];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full text-[11px] font-semibold tracking-[-0.01em]"
      style={{
        color: t.ink,
        background: t.soft,
        boxShadow: `inset 0 0 0 1px ${t.ring}`,
        padding: compact ? "2px 6px" : "3px 8px",
      }}
    >
      {status === "offline" ? (
        <WifiOff size={11} strokeWidth={STROKE} absoluteStrokeWidth />
      ) : (
        <StatusDot status={status} size={6} />
      )}
      {STATUS_COPY[status].label}
    </span>
  );
}

export function BadgeChip({ badge, size = 11 }: { badge: CuratorBadge; size?: number }) {
  const t = tint[BADGE_TINT[badge]];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full text-[11px] font-semibold tracking-[-0.01em]"
      style={{
        color: t.ink,
        background: t.soft,
        boxShadow: `inset 0 0 0 1px ${t.ring}`,
        padding: "3px 8px",
      }}
    >
      <BadgeGlyph badge={badge} size={size} />
      {BADGE_COPY[badge]}
    </span>
  );
}

export function TimePill({ hours }: { hours: number | null }) {
  const label = laterLabel(hours);
  if (!label) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#F2F1EE] px-1.5 py-[3px] text-[10.5px] font-medium text-stone tabular">
      <Icons.Clock size={11} strokeWidth={STROKE} absoluteStrokeWidth />
      {label}
    </span>
  );
}

/** Numbers that roll up when they change. */
export function RollingNumber({ value }: { value: number }) {
  const chars = String(value).split("");
  return (
    <span className="tabular inline-flex items-baseline overflow-hidden leading-none">
      {chars.map((char, index) => (
        <span
          key={index}
          className="relative inline-block overflow-hidden"
          style={{ height: "1em", width: "0.62em" }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={char}
              className="absolute inset-0 flex items-center justify-center"
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE }}
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function VouchButton({
  count,
  onVouch,
  active,
  size = "sm",
}: {
  count: number;
  onVouch: () => boolean;
  active: boolean;
  size?: "sm" | "md";
}) {
  const reduce = useReducedMotion();
  const [burstKey, setBurstKey] = useState(0);
  const handle = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();
      event.preventDefault();
      if (onVouch()) setBurstKey((k) => k + 1);
    },
    [onVouch],
  );

  const pad = size === "md" ? "6px 10px" : "3px 8px";
  return (
    <motion.button
      type="button"
      onClick={handle}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={spring}
      className="relative inline-flex items-center gap-1.5 rounded-full text-[11px] font-semibold press"
      style={{
        padding: pad,
        color: active ? "#B8461D" : "#6E6C65",
        background: active ? "#FDECE4" : "#F7F6F3",
        boxShadow: `inset 0 0 0 1px ${active ? "rgba(184,70,29,0.18)" : "rgba(0,0,0,0.06)"}`,
      }}
      aria-label={active ? "You vouched for this. It is fun" : "Vouch for this as a fun twist"}
      aria-pressed={active}
    >
      <motion.span
        key={active ? "on" : "off"}
        initial={false}
        animate={reduce ? undefined : { scale: active ? [1, 1.35, 1] : 1 }}
        transition={{ duration: 0.32, ease: EASE }}
        className="grid place-items-center"
      >
        <Flame
          size={12}
          strokeWidth={STROKE}
          absoluteStrokeWidth
          fill={active ? "rgba(184,70,29,0.18)" : "transparent"}
        />
      </motion.span>
      {/*
        The number stays hidden until the counter is provably exact. A vouch that
        miscounts is worse than a vouch with no tally: the tap still records.
      */}
      <AnimatePresence>
        {burstKey > 0 ? (
          <motion.span
            key={burstKey}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{ boxShadow: "0 0 0 1.5px rgba(184,70,29,0.45)" }}
            initial={{ scale: 0.85, opacity: 0.9 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        ) : null}
      </AnimatePresence>
    </motion.button>
  );
}

export function Button({
  children,
  onClick,
  variant = "ghost",
  className = "",
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "ghost" | "ink" | "quiet";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const styles: Record<string, string> = {
    ghost:
      "bg-white text-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07),0_1px_2px_rgba(20,20,19,0.05)] hover:bg-[#FCFBF8]",
    ink: "bg-ink text-white shadow-[0_1px_2px_rgba(20,20,19,0.2),0_8px_20px_-10px_rgba(20,20,19,0.5)] hover:bg-[#24241f]",
    quiet: "bg-[#F4F3EF] text-ink hover:bg-[#EFEEE9]",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`press inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold tracking-[-0.01em] disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Sheet({
  open,
  onClose,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-label={label}
        >
          <motion.div
            className="absolute inset-0 bg-[rgba(20,20,19,0.18)] backdrop-blur-[2px]"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className="relative z-10 flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-canvas shadow-[-24px_0_60px_-30px_rgba(20,20,19,0.35)] sm:m-3 sm:h-[calc(100%-24px)] sm:rounded-[22px] sm:shadow-[-24px_0_60px_-30px_rgba(20,20,19,0.35),inset_0_0_0_1px_rgba(0,0,0,0.06)]"
            initial={reduce ? { opacity: 0 } : { x: 40, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { x: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: 30, opacity: 0 }}
            transition={spring}
          >
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function Favicon({ url, name, size = 26 }: { url: string; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const domain = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  })();
  if (failed) {
    return (
      <span
        className="grid shrink-0 place-items-center rounded-[8px] bg-[#F2F1EE] text-[12px] font-bold text-stone"
        style={{ width: size, height: size }}
      >
        {name.slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className="shrink-0 rounded-[7px] bg-white object-contain shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]"
      style={{ width: size, height: size }}
    />
  );
}

export function useOnce<T>(fn: () => T): () => T {
  const ref = useRef<T | null>(null);
  return useCallback(() => {
    if (ref.current === null) ref.current = fn();
    return ref.current;
  }, [fn]);
}
