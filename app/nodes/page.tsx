"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Maximize2, Minimize2, RotateCcw, Layers, Box } from "lucide-react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { statusColor } from "@/lib/aqi";
import { useNodeDetail, useNodes, useSecondsAgo } from "@/lib/useLiveData";
import { NodeSlideOverPanel } from "@/components/nodes/NodeSlideOverPanel";

const Campus3DStage = dynamic(
  () => import("@/components/map/Campus3DStage"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-3xl bg-[#eef4fb]">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563eb] border-t-transparent" />
          <span className="text-xs font-semibold text-[#64748b]">
            Loading 3D campus...
          </span>
        </div>
      </div>
    ),
  }
);

const CampusMapSvg = dynamic(() => import("@/components/map/CampusMapSvg"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full animate-pulse rounded-3xl bg-[#edf3f8]" />
  ),
});

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function NodesStageWorkspace() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);

  const rawParam = searchParams.get("node");
  const parsedParam = rawParam ? Number(rawParam) : NaN;
  const selectedNodeId =
    Number.isInteger(parsedParam) && parsedParam >= 1 && parsedParam <= 9
      ? parsedParam
      : null;

  const { data: nodesData } = useNodes();
  const { data: detailData, isLoading: isDetailLoading } =
    useNodeDetail(selectedNodeId);

  const [viewMode, setViewMode] = useState<"3d" | "svg" | null>(null);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  useEffect(() => {
    const hasGl = detectWebGLSupport();
    setWebglAvailable(hasGl);
    setViewMode(!hasGl || window.innerWidth < 768 ? "svg" : "3d");
  }, []);

  const useLightweight = viewMode === "svg";

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const handleSelectNode = useCallback(
    (nodeId: number | null) => {
      if (nodeId === null) {
        router.replace("/nodes", { scroll: false });
      } else {
        router.replace(`/nodes?node=${nodeId}`, { scroll: false });
      }
    },
    [router]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedNodeId !== null) {
        handleSelectNode(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNodeId, handleSelectNode]);

  function handleResetView() {
    handleSelectNode(null);
    setResetCounter((c) => c + 1);
  }

  async function toggleFullscreen() {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  }

  const nodes = nodesData?.nodes ?? [];
  const counts = nodesData?.counts ?? {
    total: nodes.length,
    good: 0,
    moderate: 0,
    poor: 0,
    offline: 0,
  };
  const selectedNode = selectedNodeId
    ? nodes.find((n) => n.id === selectedNodeId)
    : undefined;
  const secondsAgo = useSecondsAgo(nodesData?.updatedAt);
  const isStale = nodesData ? nodesData.stale : true;

  const counterPills = [
    { label: "Total", value: counts.total, bg: "#ffffff", text: "#0f172a", dot: "#2563eb" },
    { label: "Good", value: counts.good, bg: "#dcfce7", text: "#16a34a", dot: "#22c55e" },
    { label: "Moderate", value: counts.moderate, bg: "#fef9c3", text: "#a16207", dot: "#facc15" },
    { label: "Poor", value: counts.poor, bg: "#fee2e2", text: "#dc2626", dot: "#ef4444" },
    { label: "Offline", value: counts.offline, bg: "#f1f5f9", text: "#64748b", dot: "#94a3b8" },
  ];

  const legendItems = [
    { label: "Good", color: "#22c55e" },
    { label: "Moderate", color: "#facc15" },
    { label: "Poor", color: "#ef4444" },
    { label: "Offline", color: "#94a3b8" },
  ];

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f7f9fc] px-3 py-3 sm:px-5 lg:h-[calc(100vh-68px)] lg:overflow-hidden">
      <div
        ref={stageRef}
        className="relative mx-auto aspect-[4/5] w-full max-w-[1600px] overflow-hidden rounded-3xl border border-[#e2e8f0] bg-[#eef4fb] shadow-sm sm:aspect-video lg:h-full lg:max-h-[calc(100vh-92px)]"
      >
        {/* 3D or SVG Campus Stage */}
        {viewMode === null ? (
          <div className="h-full w-full animate-pulse rounded-3xl bg-[#eef4fb]" />
        ) : useLightweight ? (
          <div
            className="h-full w-full p-4 sm:p-8"
            onClick={() => handleSelectNode(null)}
          >
            <CampusMapSvg
              selectedNodeId={selectedNodeId}
              onSelectNode={handleSelectNode}
            />
          </div>
        ) : (
          <Campus3DStage
            nodes={nodes}
            hasCampusGlb={nodesData?.hasCampusGlb ?? false}
            selectedNodeId={selectedNodeId}
            onSelectNode={handleSelectNode}
            resetCounter={resetCounter}
          />
        )}

        {/* Top-left Header Overlay */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 z-20 rounded-2xl border border-white/70 bg-white/90 px-4 py-2.5 shadow-sm backdrop-blur-md">
          <h1 className="text-[22px] font-bold leading-tight tracking-[-0.5px] text-[#0f172a] sm:text-[26px]">
            Nodes
          </h1>
          <p className="text-[12px] text-[#64748b]">
            Live status of all sensor nodes
          </p>
        </div>

        {/* Top-right Counters & Live Dot Overlay */}
        <div className="absolute right-3.5 top-3.5 z-20 flex max-w-[calc(100%-28px)] flex-wrap items-center justify-end gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/70 bg-white/90 px-2.5 py-1.5 shadow-sm backdrop-blur-md">
            {counterPills.map((pill) => (
              <span
                key={pill.label}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: pill.bg, color: pill.text }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: pill.dot }}
                />
                <span>{pill.label}</span>
                <span>{pill.value}</span>
              </span>
            ))}
            <span className="ml-1 inline-flex items-center gap-1.5 border-l border-[#e2e8f0] pl-2 text-[11px] font-semibold text-[#475569]">
              <span className="relative flex h-2 w-2 items-center justify-center">
                {!isStale && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22c55e] opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isStale ? "bg-[#94a3b8]" : "bg-[#22c55e]"
                  }`}
                />
              </span>
              <span>
                {!nodesData
                  ? "Connecting..."
                  : isStale
                    ? "Sensor offline"
                    : `Updated ${secondsAgo ?? 0}s ago`}
              </span>
            </span>
          </div>
        </div>

        {/* Bottom-left Legend & Hint */}
        <div className="pointer-events-none absolute bottom-14 left-3.5 z-20 hidden rounded-2xl border border-white/70 bg-white/90 px-3.5 py-2 shadow-sm backdrop-blur-md sm:bottom-3.5 sm:block">
          <div className="flex items-center gap-3 text-[11px] font-semibold text-[#334155]">
            {legendItems.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
          {!useLightweight && (
            <div className="mt-1 text-[10px] text-[#64748b]">
              Drag to rotate, scroll to zoom, click a node
            </div>
          )}
        </div>

        {/* Bottom-center Quick Node Chips */}
        <div className="absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-full border border-white/70 bg-white/90 px-2.5 py-1.5 shadow-sm backdrop-blur-md">
          {nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const color = statusColor(node.status);
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => handleSelectNode(node.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isSelected
                    ? "bg-[#2563eb] text-white"
                    : "bg-[#f8fafc] text-[#334155] hover:bg-slate-200/70"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: isSelected ? "#ffffff" : color,
                  }}
                />
                <span>N{node.id}</span>
                <span className="font-bold">
                  {node.status === "Offline" ? "Off" : node.aqi ?? "—"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom-right Controls */}
        <div className="absolute bottom-14 right-3.5 z-20 flex items-center gap-1.5 sm:bottom-3.5">
          <button
            type="button"
            onClick={handleResetView}
            title="Reset view"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-3 text-[11px] font-semibold text-[#334155] shadow-sm backdrop-blur-md hover:bg-white"
          >
            <RotateCcw size={13} />
            <span className="hidden xl:inline">Reset view</span>
          </button>

          {webglAvailable && (
            <button
              type="button"
              onClick={() =>
                setViewMode((v) => (v === "svg" ? "3d" : "svg"))
              }
              title={
                useLightweight
                  ? "Switch to 3D campus view"
                  : "Switch to lightweight SVG view"
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-3 text-[11px] font-semibold text-[#334155] shadow-sm backdrop-blur-md hover:bg-white"
            >
              {useLightweight ? <Box size={13} /> : <Layers size={13} />}
              <span className="hidden xl:inline">
                {useLightweight ? "3D view" : "Lightweight view"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#334155] shadow-sm backdrop-blur-md hover:bg-white"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>

        {/* Selected Node Panel (desktop right slide-over + mobile bottom sheet) */}
        <NodeSlideOverPanel
          node={selectedNode}
          detail={detailData}
          isLoading={isDetailLoading}
          onClose={() => handleSelectNode(null)}
        />
      </div>
    </main>
  );
}

export default function NodesPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100vh-68px)] bg-[#f7f9fc] px-5 py-3">
          <div className="mx-auto aspect-video w-full max-w-[1600px] animate-pulse rounded-3xl bg-[#eef4fb]" />
        </main>
      }
    >
      <NodesStageWorkspace />
    </Suspense>
  );
}
