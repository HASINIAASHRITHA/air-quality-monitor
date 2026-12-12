"use client";

import Link from "next/link";
import { useNodes, useSecondsAgo } from "@/lib/useLiveData";

export default function AlertsPage() {
  const { data } = useNodes();
  const secondsAgo = useSecondsAgo(data?.updatedAt);

  const alerts = (data?.nodes ?? [])
    .filter((node) => node.status === "Moderate" || node.status === "Poor")
    .sort((a, b) => (b.aqi ?? 0) - (a.aqi ?? 0))
    .map((node) => ({
      id: node.id,
      node: node.name,
      location: node.location,
      aqi: node.aqi ?? 0,
      status: node.status,
      time: node.stale
        ? "Sensor offline"
        : secondsAgo !== null
          ? `${secondsAgo}s ago`
          : "Just now",
      color: node.status === "Poor" ? "#ef4444" : "#ca8a04",
      bg: node.status === "Poor" ? "#fee2e2" : "#fef9c3",
    }));

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f7f9fc] px-7 py-6">
      <div className="dashboard-shell mx-auto">
        <div className="mb-5">
          <h1 className="text-[36px] font-bold tracking-[-1px] text-[#0f172a]">
            Alerts
          </h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Recent campus air quality alerts
          </p>
        </div>
        <section className="card divide-y divide-[#eef1f5] overflow-hidden">
          {!data ? (
            <div className="px-5 py-5 text-sm text-[#64748b]">
              Checking live sensor readings...
            </div>
          ) : alerts.length === 0 ? (
            <div className="px-5 py-5 text-sm text-[#64748b]">
              All campus nodes are currently within Good air quality limits.
            </div>
          ) : (
            alerts.map((alert) => (
              <Link
                key={alert.node}
                href={`/nodes?node=${alert.id}`}
                className="flex items-center gap-4 px-5 py-5 transition-colors hover:bg-slate-50"
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: alert.color }}
                />
                <div className="flex-1">
                  <div className="font-bold text-[#0f172a]">
                    {alert.node} · {alert.location}
                  </div>
                  <div className="mt-1 text-sm text-[#64748b]">
                    AQI {alert.aqi} — elevated air quality level
                  </div>
                </div>
                <span className="text-xs text-[#94a3b8]">{alert.time}</span>
                <span
                  className="min-w-[82px] rounded-full px-3 py-1.5 text-center text-xs font-bold"
                  style={{
                    color: alert.status === "Poor" ? "#dc2626" : "#a16207",
                    backgroundColor: alert.bg,
                  }}
                >
                  {alert.status}
                </span>
              </Link>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
