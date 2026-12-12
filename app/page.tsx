"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import {
  Area,
  AreaChart,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { ChartContainer } from "@/components/ui/ChartContainer";
import {
  AlertTriangle,
  BarChart3,
  Info,
  Leaf,
  MapPin,
  Thermometer,
  Check,
  Layers,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { AqiStatus } from "@/lib/aqi";
import type { NodeHistoryPoint } from "@/lib/nodes";
import { CountNumber } from "@/components/ui/CountNumber";
import { useLiveData, useSecondsAgo } from "@/lib/useLiveData";

function Pm25Icon({ color }: { color: string; size?: number; style?: CSSProperties }) {
  const dots = [
    [16, 5],
    [25, 9],
    [31, 18],
    [29, 28],
    [20, 33],
    [10, 29],
    [4, 20],
    [8, 10],
  ];
  return (
    <svg
      width="28"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.2" fill={color} />
      ))}
      <circle cx="18" cy="19" r="3.2" fill={color} />
    </svg>
  );
}

function Pm10Icon({ color }: { color: string; size?: number; style?: CSSProperties }) {
  const dots = [
    [8, 8],
    [18, 7],
    [28, 9],
    [9, 18],
    [19, 18],
    [29, 17],
    [7, 28],
    [18, 27],
    [27, 29],
  ];
  return (
    <svg
      width="28"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      {dots.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={i % 3 === 0 ? 2.6 : 2}
          fill={color}
        />
      ))}
      <circle cx="18" cy="18" r="1.8" fill={color} />
    </svg>
  );
}

function DropletIcon({ color }: { color: string; size?: number; style?: CSSProperties }) {
  return (
    <svg
      width="28"
      height="34"
      viewBox="0 0 32 36"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 3C16 3 6 15 6 23a10 10 0 0020 0C26 15 16 3 16 3z"
        fill="none"
        stroke={color}
        strokeWidth="2.4"
      />
      <path
        d="M10 24c1.2 3 3.3 4.5 6.2 4.8"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloudIcon({ color }: { color: string; size?: number; style?: CSSProperties }) {
  return (
    <svg
      width="30"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M11 27h16a6 6 0 001-12 9 9 0 00-17-2A7 7 0 0011 27z"
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const CampusMapSvg = dynamic(() => import("@/components/map/CampusMapSvg"), {
  ssr: false,
});

const STATUS_THEMES: Record<
  AqiStatus,
  {
    pillBg: string;
    pillText: string;
    badgeFill: string;
    cardBorder: string;
    cardBg: string;
    iconBg: string;
    title: string;
    message: string;
    icon: typeof Check;
  }
> = {
  Good: {
    pillBg: "#dcfce7",
    pillText: "#16a34a",
    badgeFill: "#22c55e",
    cardBorder: "#bfe5c8",
    cardBg: "#eaf8ee",
    iconBg: "#22c55e",
    title: "Air Quality is Good",
    message: "Conditions are within safe limits across campus.",
    icon: Check,
  },
  Moderate: {
    pillBg: "#fef9c3",
    pillText: "#a16207",
    badgeFill: "#eab308",
    cardBorder: "#fde047",
    cardBg: "#fefce8",
    iconBg: "#eab308",
    title: "Air Quality is Moderate",
    message: "Sensitive groups should limit outdoor activity.",
    icon: AlertTriangle,
  },
  Poor: {
    pillBg: "#fee2e2",
    pillText: "#dc2626",
    badgeFill: "#ef4444",
    cardBorder: "#fca5a5",
    cardBg: "#fef2f2",
    iconBg: "#ef4444",
    title: "Air Quality is Poor",
    message: "Air quality is unhealthy, avoid outdoor activity.",
    icon: AlertTriangle,
  },
  Offline: {
    pillBg: "#f1f5f9",
    pillText: "#64748b",
    badgeFill: "#94a3b8",
    cardBorder: "#cbd5e1",
    cardBg: "#f8fafc",
    iconBg: "#94a3b8",
    title: "Sensor Offline",
    message: "No live reading received in the last 5 minutes.",
    icon: AlertTriangle,
  },
};

function TrendLastDot({
  cx,
  cy,
  index,
  payload,
  totalLength,
  badgeColor,
}: {
  cx?: number;
  cy?: number;
  index?: number;
  payload?: NodeHistoryPoint;
  totalLength: number;
  badgeColor: string;
}) {
  if (
    cx === undefined ||
    cy === undefined ||
    totalLength === 0 ||
    index !== totalLength - 1
  ) {
    return null;
  }
  const aqiLabel = payload ? String(payload.aqi) : "";
  const width = aqiLabel.length >= 3 ? 38 : 32;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r="6"
        fill={badgeColor}
        stroke="#ffffff"
        strokeWidth="3"
      />
      <rect
        x={cx - width / 2}
        y={cy - 38}
        width={width}
        height="24"
        rx="8"
        fill={badgeColor}
      />
      <text
        x={cx}
        y={cy - 22}
        textAnchor="middle"
        fill="#ffffff"
        fontSize="12"
        fontWeight="700"
      >
        {aqiLabel}
      </text>
    </g>
  );
}

function formatAxisTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const h = date.getHours();
  const m = date.getMinutes();
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, "0")}${suffix}`;
}

function formatTooltipTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function HomePage() {
  const { data } = useLiveData();
  const secondsAgo = useSecondsAgo(data?.updatedAt);

  const summary = data?.summary;
  const history = data?.history ?? [];
  const nodes = data?.nodes ?? [];
  const overallStatus: AqiStatus = summary?.overallStatus ?? "Good";
  const statusTheme = STATUS_THEMES[overallStatus];
  const StatusIcon = statusTheme.icon;

  const isStale = data ? data.stale : true;
  const dotTooltip = !data
    ? "Connecting to sensor..."
    : isStale
      ? "Sensor offline"
      : `Live, updated ${secondsAgo ?? 0}s ago`;

  const counts = summary?.counts ?? { total: 0, good: 0, moderate: 0, poor: 0, offline: 0 };
  const pieData = [
    { value: counts.good, fill: "#22c55e" },
    { value: counts.moderate, fill: "#facc15" },
    { value: counts.poor, fill: "#ef4444" },
    { value: counts.offline, fill: "#94a3b8" },
  ].filter((slice) => slice.value > 0);

  const kpis = [
    {
      label: "AQI",
      value: summary?.avgAqi ?? null,
      unit: "",
      icon: Leaf,
      tint: "#eaf8ee",
      iconColor: "#22c55e",
      pill: summary ? overallStatus : undefined,
    },
    {
      label: "PM2.5",
      value: summary?.avgPm25 ?? null,
      unit: "µg/m³",
      icon: Pm25Icon,
      tint: "#eaf1ff",
      iconColor: "#3b82f6",
    },
    {
      label: "PM10",
      value: summary?.avgPm10 ?? null,
      unit: "µg/m³",
      icon: Pm10Icon,
      tint: "#f1ecff",
      iconColor: "#8b5cf6",
    },
    {
      label: "Temperature",
      value: summary?.temperature ?? null,
      unit: "°C",
      icon: Thermometer,
      tint: "#fff1df",
      iconColor: "#f97316",
    },
    {
      label: "Humidity",
      value: summary?.humidity ?? null,
      unit: "%",
      icon: DropletIcon,
      tint: "#eaf5ff",
      iconColor: "#3b82f6",
    },
    {
      label: "CO₂",
      value: summary?.co2 ?? null,
      unit: "ppm",
      icon: CloudIcon,
      tint: "#edf1f5",
      iconColor: "#64748b",
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <main className="dashboard-shell mx-auto px-7 pb-8 pt-6">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex items-end justify-between"
        >
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#64748b]">
              <MapPin size={14} className="text-[#2563eb]" />
              KIET Campus
            </div>
            <h1 className="text-[40px] font-bold leading-[1.1] tracking-[-1.2px] text-[#0f172a]">
              Campus Air Quality
            </h1>
            <p className="mt-2 text-[14px] text-[#64748b]">
              Real-time monitoring of air quality across campus
            </p>
          </div>
          <div className="card flex h-[68px] items-center gap-3 px-4">
            <span
              className="group/dot relative flex h-2.5 w-2.5 items-center justify-center"
              title={dotTooltip}
              aria-label={dotTooltip}
            >
              {!isStale && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22c55e] opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  isStale ? "bg-[#94a3b8]" : "bg-[#22c55e]"
                }`}
              />
              <span className="pointer-events-none absolute -top-9 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0f172a] px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity group-hover/dot:opacity-100">
                {dotTooltip}
              </span>
            </span>
            <span className="text-[13px] font-semibold text-[#334155]">
              Overall Air Quality
            </span>
            <span
              className="rounded-full px-3 py-1.5 text-[13px] font-bold"
              style={{
                backgroundColor: statusTheme.pillBg,
                color: statusTheme.pillText,
              }}
            >
              {overallStatus}
            </span>
            <button
              title={`AQI scale: 0–50 Good, 51–100 Moderate, 101+ Poor · ${dotTooltip}`}
              className="flex h-5 w-5 items-center justify-center rounded-full border border-[#dbe3ed] text-[#94a3b8]"
            >
              <Info size={12} />
            </button>
          </div>
        </motion.section>

        <motion.section
          className="kpi-grid grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
          aria-label="Air quality key metrics"
        >
          {kpis.map((kpi, index) => {
            const Icon = kpi.icon;
            return (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + index * 0.06 }}
                whileHover={{ y: -2 }}
                className="kpi-card card flex items-center px-4"
              >
                <div
                  className="mr-3 flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px]"
                  style={{ background: kpi.tint }}
                >
                  <Icon
                    size={25}
                    color={kpi.iconColor}
                    style={{ color: kpi.iconColor }}
                    strokeWidth={2}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    {kpi.label}
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span
                      className={`${
                        kpi.label === "AQI" ? "text-[24px]" : "text-[26px]"
                      } font-bold leading-none tracking-[-0.5px]`}
                    >
                      <CountNumber value={kpi.value} />
                    </span>
                    {kpi.unit && (
                      <span className="whitespace-nowrap text-[11px] text-[#94a3b8]">
                        {kpi.unit}
                      </span>
                    )}
                    {"pill" in kpi && kpi.pill && (
                      <span
                        className="ml-1 rounded-full px-2 py-1 text-[10px] font-bold"
                        style={{
                          backgroundColor: statusTheme.pillBg,
                          color: statusTheme.pillText,
                        }}
                      >
                        {kpi.pill}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.section>

        <section className="middle-grid mt-4 grid grid-cols-12 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="middle-card card col-span-12 px-5 py-4 xl:col-span-6"
          >
            <div className="flex h-7 items-center gap-2">
              <BarChart3 size={16} className="text-[#64748b]" />
              <span className="text-[14px] font-bold">AQI Trend</span>
              <span className="text-[12px] text-[#94a3b8]">(Last 24 Hours)</span>
            </div>
            <div className="h-[130px]">
              <ChartContainer>
                <AreaChart
                  data={history}
                  margin={{ top: 12, right: 16, left: -20, bottom: -4 }}
                >
                  <defs>
                    <linearGradient id="aqiFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="#22c55e"
                        stopOpacity=".25"
                      />
                      <stop
                        offset="100%"
                        stopColor="#22c55e"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#edf1f6" vertical={false} />
                  <XAxis
                    dataKey="createdAt"
                    minTickGap={42}
                    tickFormatter={formatAxisTime}
                    axisLine={false}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    domain={[0, 150]}
                    ticks={[0, 50, 100, 150]}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    labelFormatter={(label) => formatTooltipTime(String(label))}
                    contentStyle={{
                      border: "1px solid #e8ecf2",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="aqi"
                    stroke="#22c55e"
                    strokeWidth={2}
                    fill="url(#aqiFill)"
                    isAnimationActive={false}
                    dot={(dotProps) => (
                      <TrendLastDot
                        key={dotProps.index}
                        cx={dotProps.cx}
                        cy={dotProps.cy}
                        index={dotProps.index}
                        payload={dotProps.payload as NodeHistoryPoint | undefined}
                        totalLength={history.length}
                        badgeColor={statusTheme.badgeFill}
                      />
                    )}
                  />
                </AreaChart>
              </ChartContainer>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.52 }}
            className="middle-card card col-span-6 px-5 py-4 xl:col-span-3"
          >
            <div className="flex h-7 items-center gap-2">
              <Layers size={16} className="text-[#64748b]" />
              <span className="text-[14px] font-bold">Nodes Overview</span>
            </div>
            <div className="flex h-[158px] items-center">
              <div className="relative h-[150px] w-[150px]">
                <ChartContainer>
                  <PieChart>
                    <Pie
                      data={
                        pieData.length > 0
                          ? pieData
                          : [{ value: 1, fill: "#e2e8f0" }]
                      }
                      dataKey="value"
                      innerRadius={58}
                      outerRadius={76}
                      paddingAngle={pieData.length > 1 ? 3 : 0}
                      cornerRadius={5}
                      startAngle={90}
                      endAngle={-270}
                      stroke="#fff"
                      strokeWidth={3}
                      isAnimationActive={false}
                    />
                  </PieChart>
                </ChartContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[28px] font-bold leading-none">
                    {nodes.length}
                  </span>
                  <span className="mt-1 text-[13px] font-medium text-[#64748b]">
                    Nodes
                  </span>
                </div>
              </div>
              <div className="ml-2 flex flex-1 flex-col gap-3 text-[12px] text-[#64748b]">
                {[
                  ["#22c55e", "Good", counts.good],
                  ["#facc15", "Moderate", counts.moderate],
                  ["#ef4444", "Poor", counts.poor],
                ].map(([color, label, value]) => (
                  <div key={String(label)} className="flex items-center">
                    <span
                      className="mr-2 h-2 w-2 rounded-full"
                      style={{ background: String(color) }}
                    />
                    <span>{label}</span>
                    <span className="ml-auto font-bold text-[#334155]">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.58 }}
            className="middle-card col-span-6 rounded-[16px] border px-5 py-5 xl:col-span-3"
            style={{
              borderColor: statusTheme.cardBorder,
              backgroundColor: statusTheme.cardBg,
            }}
          >
            <div
              className="mb-4 flex h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: statusTheme.iconBg }}
            >
              <StatusIcon size={20} strokeWidth={3} className="text-white" />
            </div>
            <h2 className="text-[17px] font-bold">{statusTheme.title}</h2>
            <p className="mt-2 max-w-[280px] text-[12px] leading-5 text-[#64748b]">
              {statusTheme.message}
            </p>
          </motion.div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          className="map-card card group relative mt-4 p-3"
        >
          <div className="flex h-full flex-col">
            <CampusMapSvg />
            <button
              type="button"
              title="Switch campus view"
              aria-label="Switch campus view"
              className="absolute bottom-5 right-5 z-30 flex h-9 w-9 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#64748b] opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
            >
              <Layers size={16} />
            </button>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
