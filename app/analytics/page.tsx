"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ui/ChartContainer";
import { useLiveData, useNodes } from "@/lib/useLiveData";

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

export default function AnalyticsPage() {
  const { data: liveData } = useLiveData();
  const { data: nodesData } = useNodes();
  const history = liveData?.history ?? [];
  const nodeData = (nodesData?.nodes ?? []).map((node) => ({
    name: `Node ${node.id}`,
    aqi: node.aqi ?? 0,
  }));

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f7f9fc] px-7 py-6">
      <div className="dashboard-shell mx-auto">
        <div className="mb-5">
          <h1 className="text-[36px] font-bold tracking-[-1px] text-[#0f172a]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Campus air quality trends and node comparison
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="card h-[360px] p-5">
            <h2 className="text-sm font-bold text-[#0f172a]">
              AQI Trend — Last 24 Hours
            </h2>
            <div className="mt-4 h-[290px]">
              <ChartContainer>
                <LineChart
                  data={history}
                  margin={{ top: 8, right: 12, left: -15, bottom: 0 }}
                >
                  <CartesianGrid stroke="#edf1f6" vertical={false} />
                  <XAxis
                    dataKey="createdAt"
                    minTickGap={42}
                    tickFormatter={formatAxisTime}
                    axisLine={false}
                    tickLine={false}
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
                  <Line
                    type="monotone"
                    dataKey="aqi"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ChartContainer>
            </div>
          </section>
          <section className="card h-[360px] p-5">
            <h2 className="text-sm font-bold text-[#0f172a]">AQI by Node</h2>
            <div className="mt-4 h-[290px]">
              <ChartContainer>
                <BarChart
                  data={nodeData}
                  margin={{ top: 8, right: 12, left: -15, bottom: 0 }}
                >
                  <CartesianGrid stroke="#edf1f6" vertical={false} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <YAxis
                    domain={[0, 150]}
                    ticks={[0, 50, 100, 150]}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      border: "1px solid #e8ecf2",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="aqi"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ChartContainer>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
