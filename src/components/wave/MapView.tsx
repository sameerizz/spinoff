"use client";

import {
  Background,
  BackgroundVariant,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import dagre from "dagre";
import { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { Layers } from "lucide-react";
import { STROKE } from "@/components/icons";
import { BRANCH_TINT, BranchGlyph, BadgeGlyph, tint } from "@/components/icons";
import { Favicon, StatusDot, TimePill, VouchButton, spring } from "@/components/ui";
import { BRANCHES, type AppEntry, type BranchKey, type Wave } from "@/lib/types";
import { BADGE_COPY, formatViews, laterLabel } from "@/lib/format";

export type MapHandlers = {
  onOpen: (appId: string) => void;
  onHover: (appId: string | null) => void;
  onOpenClones: () => void;
  onVouch: (appId: string) => boolean;
  vouchedIds: Set<string>;
  dimmedIds: Set<string>;
  activePath: Set<string>;
  hoveredId: string | null;
};

type RootData = { app: AppEntry; dimmed: boolean; hovered: boolean } & Pick<
  MapHandlers,
  "onOpen" | "onHover" | "onVouch" | "vouchedIds"
>;
type AppData = {
  app: AppEntry;
  branch: BranchKey;
  dimmed: boolean;
  hovered: boolean;
} & Pick<MapHandlers, "onOpen" | "onHover" | "onVouch" | "vouchedIds">;
type BranchData = { branch: BranchKey; count: number; dimmed: boolean };
type CloneData = { count: number; dimmed: boolean; onOpenClones: () => void };

type RootNode = Node<RootData, "root">;
type AppNode = Node<AppData, "app">;
type BranchNode = Node<BranchData, "branch">;
type CloneNode = Node<CloneData, "clones">;

const SIZES = {
  root: { width: 300, height: 168 },
  branch: { width: 188, height: 40 },
  app: { width: 248, height: 104 },
  clones: { width: 208, height: 66 },
} as const;

const RootCard = memo(function RootCard({ data }: NodeProps<RootNode>) {
  const { app, dimmed, hovered, onOpen, onHover, onVouch, vouchedIds } = data;
  const views = formatViews(app.views);
  return (
    <div
      onMouseEnter={() => onHover(app.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onOpen(app.id)}
      className="group h-full w-full cursor-pointer"
      style={{ opacity: dimmed ? 0.45 : 1, transition: "opacity 220ms cubic-bezier(0.22,1,0.36,1)" }}
    >
      <Handle type="target" position={Position.Left} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <Handle type="source" position={Position.Right} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <motion.div
        whileHover={{ y: -3 }}
        transition={spring}
        className="card-tile relative flex h-full w-full flex-col justify-between rounded-[20px] p-4"
        style={{ boxShadow: "inset 0 0 0 1px rgba(141,106,18,0.22), 0 2px 3px rgba(20,20,19,0.04), 0 16px 34px -18px rgba(20,20,19,0.24), 0 36px 70px -40px rgba(141,106,18,0.35)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Favicon url={app.url} name={app.name} size={30} />
            <div className="min-w-0">
              <div className="truncate text-[15px] font-extrabold leading-tight tracking-[-0.03em]">{app.name}</div>
              <div className="mt-0.5 truncate font-mono text-[10.5px] text-stone">
                {app.creatorHandle ? `@${app.creatorHandle}` : "creator unknown"}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1D8] px-2 py-[3px] text-[10.5px] font-bold text-[#8D6A12] shadow-[inset_0_0_0_1px_rgba(141,106,18,0.18)]">
            <BadgeGlyph badge="original" size={11} />
            {BADGE_COPY.original}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-[12.5px] leading-[1.45] text-[#4A4943]">{app.twist}</p>

        <div className="mt-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <StatusDot status={app.status} size={7} />
            <span className="font-mono text-[10.5px] tabular text-stone">
              {views ?? "no view count"} · 4 Dec 2026
            </span>
          </div>
          <div className="flex items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
            <VouchButton
              count={app.vouches}
              active={vouchedIds.has(app.id)}
              onVouch={() => onVouch(app.id)}
            />
          </div>
        </div>
        {hovered ? (
          <motion.span
            layoutId="root-glow"
            className="pointer-events-none absolute -inset-px rounded-[20px]"
            style={{ boxShadow: "0 0 0 1.5px rgba(141,106,18,0.35)" }}
          />
        ) : null}
      </motion.div>
    </div>
  );
});

const AppCard = memo(function AppCard({ data }: NodeProps<AppNode>) {
  const { app, branch, dimmed, onOpen, onHover, onVouch, vouchedIds } = data;
  const t = tint[BRANCH_TINT[branch]];
  const badgeTone = app.badge === "hidden-gem" ? tint.violet : app.badge === "worth-trying" ? tint.coral : tint.stone;
  return (
    <div
      onMouseEnter={() => onHover(app.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onOpen(app.id)}
      className="h-full w-full cursor-pointer"
      style={{ opacity: dimmed ? 0.45 : 1, transition: "opacity 220ms cubic-bezier(0.22,1,0.36,1)" }}
    >
      <Handle type="target" position={Position.Left} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <Handle type="source" position={Position.Right} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <motion.div
        whileHover={{ y: -2.5 }}
        transition={spring}
        className="card-tile group relative flex h-full w-full flex-col justify-between rounded-[16px] px-2.5 py-2 hover:card-tile-lift"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Favicon url={app.url} name={app.name} size={22} />
            <div className="min-w-0">
              <div className="truncate text-[13px] font-bold leading-tight tracking-[-0.02em]">{app.name}</div>
              <div className="mt-0.5 flex items-center gap-1">
                <StatusDot status={app.status} size={5.5} />
                <span className="font-mono text-[9.5px] tabular text-stone-soft">
                  {app.status === "unknown" ? "checking" : app.status}
                </span>
              </div>
            </div>
          </div>
          <TimePill hours={app.hoursAfter} />
        </div>

        <p className="mt-1 line-clamp-1 text-[11.5px] leading-[1.35] text-[#3D3C37]">{app.twist}</p>

        <div className="mt-auto flex items-center justify-between pt-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full px-1.5 py-[2px] text-[10px] font-semibold"
            style={{ color: badgeTone.ink, background: badgeTone.soft, boxShadow: `inset 0 0 0 1px ${badgeTone.ring}` }}
          >
            <BadgeGlyph badge={app.badge} size={10} />
            {BADGE_COPY[app.badge]}
          </span>
          <div onClick={(event) => event.stopPropagation()}>
            <VouchButton count={app.vouches} active={vouchedIds.has(app.id)} onVouch={() => onVouch(app.id)} />
          </div>
        </div>
        <span
          className="pointer-events-none absolute inset-y-0 left-0 w-[2px] rounded-l-[16px] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{ background: t.ink }}
        />
      </motion.div>
    </div>
  );
});

const BranchPill = memo(function BranchPill({ data }: NodeProps<BranchNode>) {
  const { branch, count, dimmed } = data;
  const t = tint[BRANCH_TINT[branch]];
  return (
    <div
      className="flex h-full w-full items-center"
      style={{ opacity: dimmed ? 0.45 : 1, transition: "opacity 220ms ease" }}
    >
      <Handle type="target" position={Position.Left} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <Handle type="source" position={Position.Right} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <span
        className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[12px] font-bold tracking-[-0.01em]"
        style={{ color: t.ink, boxShadow: `inset 0 0 0 1px ${t.ring}, 0 2px 6px -2px rgba(20,20,19,0.1)` }}
      >
        <span
          className="grid h-[20px] w-[20px] place-items-center rounded-[6px]"
          style={{ background: t.soft, color: t.ink }}
        >
          <BranchGlyph branch={branch} size={12} />
        </span>
        {BRANCHES[branch].label}
        <span className="font-mono text-[10px] font-medium tabular text-stone-soft">{count}</span>
      </span>
    </div>
  );
});

const ClonePile = memo(function ClonePile({ data }: NodeProps<CloneNode>) {
  const { count, dimmed, onOpenClones } = data;
  return (
    <div
      className="h-full w-full"
      style={{ opacity: dimmed ? 0.45 : 1, transition: "opacity 220ms ease" }}
    >
      <Handle type="target" position={Position.Left} className="!h-0 !w-0 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      <motion.button
        type="button"
        onClick={onOpenClones}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        transition={spring}
        className="card-tile relative flex h-full w-full items-center gap-2.5 rounded-[16px] px-3 text-left"
      >
        <span className="relative h-[26px] w-[26px] shrink-0">
          <span className="absolute inset-0 translate-x-[3px] translate-y-[-3px] rounded-[7px] bg-[#EFEEE9] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]" />
          <span className="absolute inset-0 translate-x-[1.5px] translate-y-[-1.5px] rounded-[7px] bg-[#F5F4F0] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]" />
          <span className="absolute inset-0 grid place-items-center rounded-[7px] bg-white text-stone shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]">
            <Layers size={13} strokeWidth={STROKE} absoluteStrokeWidth />
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-[12.5px] font-bold leading-tight tracking-[-0.02em] tabular">
            +{count} Straight Copies
          </span>
          <span className="mt-0.5 block text-[10.5px] text-stone">The clone pile</span>
        </span>
      </motion.button>
    </div>
  );
});

const nodeTypes = { root: RootCard, app: AppCard, branch: BranchPill, clones: ClonePile };

const COL_W = 288;
const ROW_H = 112;
const PER_COL = 7;

/**
 * Branch-column layout. dagre stacks every child of a rank into one column,
 * which turned 40 cards into an unreadable tower. Each branch gets its own
 * block of columns instead: root on the left, a pill per branch, then that
 * branch's apps stacked in columns of seven.
 */
function computePositions(
  branches: BranchKey[],
  twists: AppEntry[],
  hasClones: boolean,
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = { root: { x: 0, y: 0 } };
  const pillX = 262;
  const branchCount = Math.max(1, branches.length);
  let cursorX = 520;

  branches.forEach((branch, index) => {
    const items = twists.filter((app) => app.branch === branch);
    const columns = Math.max(1, Math.ceil(items.length / PER_COL));
    const pillY = (index - (branchCount - 1) / 2) * 150;

    positions[`branch:${branch}`] = { x: pillX, y: pillY };

    items.forEach((app, itemIndex) => {
      const column = Math.floor(itemIndex / PER_COL);
      const row = itemIndex % PER_COL;
      positions[app.id] = {
        x: cursorX + column * COL_W,
        y: (row - (PER_COL - 1) / 2) * ROW_H,
      };
    });

    cursorX += columns * COL_W + 26;
  });

  if (hasClones) {
    positions.clones = { x: pillX, y: ((PER_COL - 1) / 2) * ROW_H + 130 };
  }

  return positions;
}

export function MapView({ wave, handlers }: { wave: Wave; handlers: MapHandlers }) {
  const { nodes, edges } = useMemo(() => {
    const branchesPresent = (Object.keys(BRANCHES) as BranchKey[]).filter((key) =>
      wave.apps.some((app) => app.branch === key),
    );
    const clones = wave.apps.filter((app) => app.badge === "straight-copy");
    const twists = wave.apps.filter((app) => app.badge !== "straight-copy");
    const positions = computePositions(branchesPresent, twists, clones.length > 0);

    const rfNodes: (RootNode | AppNode | BranchNode | CloneNode)[] = [];
    const at = (id: string) => positions[id] ?? { x: 0, y: 0 };

    rfNodes.push({
      id: "root",
      type: "root",
      position: { x: at("root").x - SIZES.root.width / 2, y: at("root").y - SIZES.root.height / 2 },
      data: {
        app: wave.original,
        dimmed: handlers.dimmedIds.has(wave.original.id),
        hovered: handlers.hoveredId === wave.original.id,
        onOpen: handlers.onOpen,
        onHover: handlers.onHover,
        onVouch: handlers.onVouch,
        vouchedIds: handlers.vouchedIds,
      },
      style: { width: SIZES.root.width, height: SIZES.root.height },
      draggable: false,
    });

    for (const branch of branchesPresent) {
      const id = `branch:${branch}`;
      rfNodes.push({
        id,
        type: "branch",
        position: { x: at(id).x - SIZES.branch.width / 2, y: at(id).y - SIZES.branch.height / 2 },
        data: {
          branch,
          count: wave.apps.filter((app) => app.branch === branch).length,
          dimmed: handlers.hoveredId !== null && !handlers.activePath.has(id),
        },
        style: { width: SIZES.branch.width, height: SIZES.branch.height },
        draggable: false,
        selectable: false,
      });
    }

    for (const app of twists) {
      rfNodes.push({
        id: app.id,
        type: "app",
        position: { x: at(app.id).x - SIZES.app.width / 2, y: at(app.id).y - SIZES.app.height / 2 },
        data: {
          app,
          branch: app.branch as BranchKey,
          dimmed: handlers.dimmedIds.has(app.id),
          hovered: handlers.hoveredId === app.id,
          onOpen: handlers.onOpen,
          onHover: handlers.onHover,
          onVouch: handlers.onVouch,
          vouchedIds: handlers.vouchedIds,
        },
        style: { width: SIZES.app.width, height: SIZES.app.height },
        draggable: false,
      });
    }

    if (clones.length > 0) {
      rfNodes.push({
        id: "clones",
        type: "clones",
        position: { x: at("clones").x - SIZES.clones.width / 2, y: at("clones").y - SIZES.clones.height / 2 },
        data: { count: clones.length, dimmed: false, onOpenClones: handlers.onOpenClones },
        style: { width: SIZES.clones.width, height: SIZES.clones.height },
        draggable: false,
      });
    }

    const graphEdges = [
      ...branchesPresent.map((branch) => ({ source: "root", target: `branch:${branch}` })),
      ...twists.map((app) => ({ source: `branch:${app.branch}`, target: app.id })),
      ...(clones.length > 0 ? [{ source: "root", target: "clones" }] : []),
    ];

    const rfEdges: Edge[] = graphEdges.map((edge, index) => {
      const onPath = handlers.activePath.has(edge.source) && handlers.activePath.has(edge.target);
      const branchOfTarget = edge.target.startsWith("branch:")
        ? (edge.target.replace("branch:", "") as BranchKey)
        : (wave.apps.find((app) => app.id === edge.target)?.branch as BranchKey | undefined);
      const tone = branchOfTarget && BRANCH_TINT[branchOfTarget] ? tint[BRANCH_TINT[branchOfTarget]] : tint.stone;
      return {
        id: `e-${index}`,
        source: edge.source,
        target: edge.target,
        type: "default",
        animated: false,
        style: {
          stroke: onPath ? tone.ink : "rgba(20,20,19,0.13)",
          strokeWidth: onPath ? 2 : 1.25,
          strokeOpacity: handlers.hoveredId ? (onPath ? 0.95 : 0.28) : 1,
          filter: onPath ? `drop-shadow(0 0 6px ${tone.ring})` : undefined,
        },
      };
    });

    return { nodes: rfNodes, edges: rfEdges };
  }, [wave, handlers]);

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.08, minZoom: 0.3, maxZoom: 0.92 }}
        minZoom={0.25}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        panOnScroll
        zoomOnDoubleClick={false}
        proOptions={{ hideAttribution: true }}
        className="[&_.react-flow__pane]:cursor-grab"
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="rgba(20,20,19,0.10)" />
      </ReactFlow>
    </div>
  );
}
