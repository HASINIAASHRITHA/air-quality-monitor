"use client";

import { getAqiStatus, statusColor } from "@/lib/aqi";
import { useNodes } from "@/lib/useLiveData";
import type { CSSProperties } from "react";

const LABEL_OFFSETS: Record<number, { dx: number; dy: number }> = {
  1: { dx: -56, dy: 0 },
  2: { dx: -22, dy: -8 },
  3: { dx: -56, dy: -8 },
  4: { dx: -56, dy: 0 },
  5: { dx: -96, dy: 0 },
  6: { dx: -112, dy: -6 },
  7: { dx: -56, dy: 0 },
  8: { dx: -56, dy: 0 },
  9: { dx: -56, dy: 0 },
};

type CampusMapSvgProps = {
  selectedNodeId?: number | null;
  onSelectNode?: (nodeId: number | null) => void;
  dimmedExceptNodeId?: number;
};

export default function CampusMapSvg({
  selectedNodeId,
  onSelectNode,
  dimmedExceptNodeId,
}: CampusMapSvgProps) {
  const { data } = useNodes();
  const nodes = data?.nodes ?? [];

  const buildings = [
    { x: 220, y: 95, w: 150, d: 72, h: 78, label: "CSE" },
    { x: 430, y: 70, w: 130, d: 64, h: 68, label: "LIBRARY" },
    { x: 610, y: 105, w: 170, d: 78, h: 92, label: "ADMIN" },
    { x: 195, y: 210, w: 190, d: 82, h: 66, label: "HOSTEL" },
    { x: 430, y: 205, w: 145, d: 70, h: 58, label: "BLOCK" },
    { x: 630, y: 225, w: 155, d: 74, h: 70, label: "WORKSHOP" },
    { x: 820, y: 115, w: 120, d: 58, h: 62, label: "SCIENCE" },
    { x: 105, y: 125, w: 95, d: 48, h: 54, label: "GATE" },
    { x: 850, y: 235, w: 105, d: 52, h: 48, label: "CANTEEN" },
    { x: 690, y: 318, w: 125, d: 58, h: 44, label: "STUDIO" },
  ];

  const trees = Array.from({ length: 100 }, (_, i) => {
    const edge = i % 4;
    if (edge === 0) return { x: 95 + (i % 12) * 28, y: 75 + (i % 5) * 45 };
    if (edge === 1) return { x: 980 + (i % 10) * 42, y: 55 + (i % 7) * 38 };
    if (edge === 2) return { x: 145 + (i % 16) * 52, y: 348 - (i % 4) * 8 };
    return { x: 420 + (i % 17) * 38, y: 42 + (i % 6) * 18 };
  });

  return (
    <div className="relative h-full w-full overflow-visible rounded-[24px] bg-[#edf3f8]">
      <svg viewBox="0 0 1500 420" preserveAspectRatio="xMidYMid meet" className="h-full w-full" role="img" aria-label="Isometric campus sensor map">
        <defs>
          <filter id="platformShadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#64748b" floodOpacity=".14" /></filter>
          <filter id="labelShadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#475569" floodOpacity=".16" /></filter>
          <linearGradient id="platformTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#edf5e9"/><stop offset="1" stopColor="#dfeadc"/></linearGradient>
        </defs>

        <ellipse cx="750" cy="370" rx="650" ry="28" fill="#dfe6ea" opacity=".75" />
        <path d="M90 125 L760 38 L1410 205 L750 382 Z" fill="#cfd8dc" filter="url(#platformShadow)"/>
        <path d="M90 112 L760 25 L1410 192 L750 369 Z" fill="url(#platformTop)" stroke="#f8fafc" strokeWidth="14"/>

        <g opacity=".98">
          <path d="M115 300 L670 198 L790 229 L230 335 Z" fill="#d7dee1" stroke="#f8fafc" strokeWidth="5"/>
          <path d="M560 50 L640 38 L745 205 L665 218 Z" fill="#dbe1e3" stroke="#f8fafc" strokeWidth="5"/>
          <path d="M800 92 L1430 248 L1400 278 L770 122 Z" fill="#d5dddf" stroke="#f8fafc" strokeWidth="5"/>
          <path d="M930 55 L990 70 L1060 300 L1000 286 Z" fill="#dfe4e5" stroke="#f8fafc" strokeWidth="5"/>
          <path d="M270 88 L760 40 L780 78 L290 126 Z" fill="#eff3f4" opacity=".85"/>
        </g>

        {buildings.map((b) => (
          <g key={b.label} filter="url(#platformShadow)">
            <path d={`M${b.x} ${b.y} l${b.w} -${Math.round(b.d * .42)} l${b.d} ${Math.round(b.d * .35)} l-${b.w} ${Math.round(b.d * .45)} Z`} fill="#e8edef" stroke="#d5dde1" strokeWidth="2"/>
            <path d={`M${b.x} ${b.y + Math.round(b.d * .38)} l${b.w} -${Math.round(b.d * .05)} v${b.h} l-${b.w} ${Math.round(b.d * .08)} Z`} fill="#bdc8cd"/>
            <path d={`M${b.x + b.w} ${b.y + Math.round(b.d * .33)} l${b.d} ${Math.round(b.d * .35)} v${b.h} l-${b.d} -${Math.round(b.d * .38)} Z`} fill="#aebac0"/>
            {Array.from({ length: 4 }, (_, r) => (
              <g key={r}><rect x={b.x + 18 + r * 28} y={b.y + 28} width="14" height="10" rx="2" fill="#f7fafb" opacity=".95"/><rect x={b.x + b.w + 8} y={b.y + 50 + r * 17} width="11" height="8" rx="1" fill="#eaf0f2" opacity=".9"/></g>
            ))}
          </g>
        ))}

        <g transform="translate(1125 205)">
          <ellipse cx="125" cy="82" rx="205" ry="82" fill="#b8c3c7" opacity=".7"/>
          <ellipse cx="125" cy="72" rx="205" ry="82" fill="#dc5d58"/>
          <ellipse cx="125" cy="72" rx="180" ry="63" fill="#65a96f"/>
          <ellipse cx="125" cy="72" rx="155" ry="48" fill="#75b67b"/>
          <ellipse cx="125" cy="72" rx="128" ry="35" fill="#82bf82"/>
          <path d="M-20 72 Q125 118 270 72" fill="none" stroke="#f1f5ef" strokeWidth="5" strokeDasharray="16 10"/>
        </g>

        {trees.map((tree, i) => {
          const highlight = i % 3 === 0;
          return (
            <g key={i} transform={`translate(${tree.x} ${tree.y})`}>
              <ellipse cy="12" rx="11" ry="5" fill="#9eaf91" opacity=".55"/>
              <rect x="-2" y="0" width="4" height="10" rx="2" fill="#7e9b65"/>
              <circle cy="-3" r={highlight ? 11 : 9} fill={highlight ? "#56A95A" : "#3D9650"}/>
              <circle cx="-4" cy="-7" r="6" fill="#73B867" opacity=".95"/>
            </g>
          );
        })}

      </svg>
      {nodes.map((node) => {
        const pos = node.mapPosition ?? { x: node.x, y: node.y };
        const offset = LABEL_OFFSETS[node.id] ?? { dx: -56, dy: 0 };
        const status = node.status ?? getAqiStatus(node.aqi ?? 0);
        const color = statusColor(status);
        const isOffline = status === "Offline";
        const isSelected = selectedNodeId === node.id;
        const isDimmed =
          dimmedExceptNodeId !== undefined && dimmedExceptNodeId !== node.id;

        return (
          <button
            key={node.id}
            type="button"
            onClick={
              onSelectNode
                ? (e) => {
                    e.stopPropagation();
                    onSelectNode(node.id);
                  }
                : undefined
            }
            aria-label={`${node.name} ${node.location}, ${
              isOffline ? "Offline" : `AQI ${node.aqi ?? "—"}`
            }`}
            aria-pressed={onSelectNode ? isSelected : undefined}
            className={`group/tower absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 transition-all duration-150 hover:z-30 hover:scale-105 ${
              onSelectNode ? "cursor-pointer" : ""
            } ${isSelected || dimmedExceptNodeId === node.id ? "z-30 scale-105" : "z-10"} ${
              isDimmed ? "opacity-45 hover:opacity-90" : ""
            }`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          >
            <span
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all ${
                isSelected ? "h-14 w-14" : "h-10 w-10"
              } ${isOffline ? "border-4" : "sensor-ring"}`}
              style={
                isOffline
                  ? {
                      borderColor: color,
                      background: "rgba(148, 163, 184, 0.14)",
                    }
                  : ({ "--ring-color": color } as CSSProperties)
              }
            />
            <svg className="absolute left-1/2 top-[2px] h-8 w-6 -translate-x-1/2 drop-shadow-sm" viewBox="0 0 24 32" aria-hidden="true">
              <path d="M12 2 L3 30 M12 2 L21 30 M5 24 L19 24 M7 18 L17 18 M9 11 L15 11" fill="none" stroke={isSelected ? "#2563eb" : "#64748B"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="12" cy="2" r="2.5" fill={isSelected ? "#2563eb" : "#64748B"} />
            </svg>
            <span
              className="absolute z-20"
              style={{ left: offset.dx, top: -74 + offset.dy, width: 112 }}
            >
              <span
                className={`block w-[112px] rounded-xl border bg-white px-[10px] py-2 text-left shadow-[0_5px_14px_rgba(15,23,42,.14)] transition-all group-hover/tower:border-[#93c5fd] ${
                  isSelected
                    ? "border-[#2563eb] ring-2 ring-[#2563eb]/30"
                    : "border-[#e5eaf0]"
                }`}
              >
                <span className="flex items-center gap-2 leading-none">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-[12px] font-semibold text-[#0f172a]">Node {node.id}</span>
                </span>
                <span className="mt-1 block text-[11px] leading-none text-[#64748b]">{node.location}</span>
                <span className="mt-1 block text-[14px] font-bold leading-none text-[#0f172a]">
                  {isOffline ? "Offline" : `AQI ${node.aqi ?? "—"}`}
                </span>
              </span>
              <span
                className={`mx-auto mt-[2px] block h-[10px] w-px ${
                  isSelected ? "bg-[#2563eb]" : "bg-[#94a3b8]"
                }`}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}
