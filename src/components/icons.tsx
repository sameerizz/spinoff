import {
  ArrowUpRight,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CornerDownRight,
  Crown,
  ExternalLink,
  Flame,
  Gamepad2,
  Gem,
  GitBranch,
  Layers,
  List as ListIcon,
  Network,
  Plus,
  Play,
  Search,
  Share2,
  Sparkles,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import type { BranchKey, CuratorBadge, LiveStatus } from "@/lib/types";

export const STROKE = 1.75;

export const tint = {
  amber: { ink: "#A1650B", soft: "#FDF3E0", ring: "rgba(161,101,11,0.16)" },
  coral: { ink: "#B8461D", soft: "#FDECE4", ring: "rgba(184,70,29,0.16)" },
  cobalt: { ink: "#2450C8", soft: "#EAEEFF", ring: "rgba(36,80,200,0.16)" },
  violet: { ink: "#6A3EC2", soft: "#F2ECFE", ring: "rgba(106,62,194,0.16)" },
  emerald: { ink: "#0A7D5A", soft: "#E4F5EE", ring: "rgba(10,125,90,0.16)" },
  gold: { ink: "#8D6A12", soft: "#FBF1D8", ring: "rgba(141,106,18,0.18)" },
  stone: { ink: "#6E6C65", soft: "#F2F1EE", ring: "rgba(110,108,101,0.16)" },
  danger: { ink: "#B23B32", soft: "#FBE9E7", ring: "rgba(178,59,50,0.16)" },
} as const;

export type TintKey = keyof typeof tint;

export const BRANCH_TINT: Record<BranchKey, TintKey> = {
  watch: "amber",
  play: "coral",
  vibe: "violet",
  niche: "cobalt",
};

export const BADGE_TINT: Record<CuratorBadge, TintKey> = {
  original: "gold",
  "worth-trying": "coral",
  "hidden-gem": "violet",
  "straight-copy": "stone",
};

export const STATUS_TINT: Record<LiveStatus, TintKey> = {
  online: "emerald",
  slow: "amber",
  offline: "danger",
  unknown: "stone",
};

export function BranchGlyph({ branch, size = 15 }: { branch: BranchKey; size?: number }) {
  const props = { size, strokeWidth: STROKE, absoluteStrokeWidth: true } as const;
  switch (branch) {
    case "watch":
      return <Play {...props} />;
    case "play":
      return <Gamepad2 {...props} />;
    case "vibe":
      return <Sparkles {...props} />;
    case "niche":
      return <Users {...props} />;
  }
}

export function BadgeGlyph({ badge, size = 14 }: { badge: CuratorBadge; size?: number }) {
  const props = { size, strokeWidth: STROKE, absoluteStrokeWidth: true } as const;
  switch (badge) {
    case "original":
      return <Crown {...props} />;
    case "worth-trying":
      return <Flame {...props} />;
    case "hidden-gem":
      return <Gem {...props} />;
    case "straight-copy":
      return <Copy {...props} />;
  }
}

export const Icons = {
  ArrowUpRight,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CornerDownRight,
  Crown,
  ExternalLink,
  Flame,
  Gem,
  GitBranch,
  Layers,
  List: ListIcon,
  Network,
  Plus,
  Search,
  Share2,
  Sparkles,
  WifiOff,
  X,
};
