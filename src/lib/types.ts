export type BranchKey = "watch" | "play" | "vibe" | "niche";

export type LiveStatus = "online" | "slow" | "offline" | "unknown";

export type CuratorBadge = "original" | "worth-trying" | "hidden-gem" | "straight-copy";

/** A single health probe. Kept in a rolling 24-slot window. */
export interface HealthTick {
  at: string;
  ok: boolean;
  ms: number | null;
}

export interface AppEntry {
  id: string;
  name: string;
  url: string;
  /** Plain-English one-liner. The twist, never jargon. */
  twist: string;
  /** X handle of whoever built it, without the @. */
  creatorHandle: string | null;
  /** Direct link to the post that announced it, when we verified one. */
  postUrl: string | null;
  /** Branch it hangs off. The root original uses "original". */
  branch: BranchKey | "original";
  badge: CuratorBadge;
  /** Hours after the original launched. Null for the original itself. */
  hoursAfter: number | null;
  /** Views on the launch post, when the source states it. */
  views: number | null;
  vouches: number;
  status: LiveStatus;
  /** Median response time of the last probe, in ms. */
  latencyMs: number | null;
  lastCheckedAt: string | null;
  health: HealthTick[];
  /** Where we got the facts from, for provenance. */
  sourceUrl: string | null;
  notes?: string;
  /** Set when the entry is not yet published (pending review queue). */
  pending?: boolean;
}

export interface Wave {
  slug: string;
  number: number;
  title: string;
  /** The original app this wave is about. */
  subject: string;
  original: AppEntry;
  apps: AppEntry[];
  createdAt: string;
  /** One line of context shown under the wave switcher. */
  blurb: string;
}

export interface Submission {
  id: string;
  url: string;
  postUrl: string | null;
  name: string;
  creatorHandle: string | null;
  branch: BranchKey;
  twist: string;
  submittedAt: string;
  waveSlug: string;
  status: "pending" | "approved" | "rejected";
  badge?: CuratorBadge;
}

export const BRANCHES: Record<
  BranchKey,
  { label: string; icon: "watch" | "play" | "vibe" | "niche"; tint: string; blurb: string }
> = {
  watch: {
    label: "Watch Together",
    icon: "watch",
    tint: "amber",
    blurb: "YouTube, music and streams, with a stranger beside you",
  },
  play: {
    label: "Play Instead",
    icon: "play",
    tint: "coral",
    blurb: "Games, drawing and trivia instead of small talk",
  },
  vibe: {
    label: "New Vibe",
    icon: "vibe",
    tint: "violet",
    blurb: "Voice, photos, emoji, timers. Same chat, different feel",
  },
  niche: {
    label: "Niche Rooms",
    icon: "niche",
    tint: "cobalt",
    blurb: "For devs, founders, locals and specific crowds",
  },
};
