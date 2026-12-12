"use client";

import { useLiveData } from "@/lib/useLiveData";

function formatReportDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ReportsPage() {
  const { data } = useLiveData();
  const history = data?.history ?? [];
  const rows = [...history].reverse();

  function downloadCSV() {
    const header = "Timestamp,AQI,PM2.5,PM10,Temperature,Humidity,CO2,Status";
    const csvRows = history.map(
      (row) =>
        `"${row.createdAt}",${row.aqi},${row.pm25 ?? ""},${row.pm10 ?? ""},${row.temperature ?? ""},${row.humidity ?? ""},${row.co2 ?? ""},${row.status}`
    );
    const blob = new Blob([[header, ...csvRows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "campus-air-quality.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f7f9fc] px-7 py-6">
      <div className="dashboard-shell mx-auto">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h1 className="text-[36px] font-bold tracking-[-1px] text-[#0f172a]">
              Reports
            </h1>
            <p className="mt-1 text-sm text-[#64748b]">
              24-hour campus air quality readings
            </p>
          </div>
          <button
            onClick={downloadCSV}
            disabled={history.length === 0}
            className="rounded-full bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
          >
            Download CSV
          </button>
        </div>
        <section className="card overflow-hidden">
          <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr] border-b border-[#e8ecf2] px-5 py-3 text-xs font-semibold text-[#64748b]">
            <span>Date</span>
            <span>Average AQI</span>
            <span>PM2.5</span>
            <span>PM10</span>
            <span>Status</span>
          </div>
          {rows.length === 0 ? (
            <div className="px-5 py-4 text-sm text-[#64748b]">
              {data ? "No readings recorded in the last 24 hours." : "Loading readings..."}
            </div>
          ) : (
            rows.map((row) => (
              <div
                key={row.createdAt}
                className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr] items-center border-b border-[#f1f4f8] px-5 py-4 text-sm last:border-b-0"
              >
                <span className="font-medium text-[#0f172a]">
                  {formatReportDate(row.createdAt)}
                </span>
                <span className="font-bold">{row.aqi}</span>
                <span>{row.pm25 !== null ? `${row.pm25} µg/m³` : "—"}</span>
                <span>{row.pm10 !== null ? `${row.pm10} µg/m³` : "—"}</span>
                <span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      row.status === "Good"
                        ? "bg-[#dcfce7] text-[#16a34a]"
                        : row.status === "Moderate"
                          ? "bg-[#fef9c3] text-[#a16207]"
                          : "bg-[#fee2e2] text-[#dc2626]"
                    }`}
                  >
                    {row.status}
                  </span>
                </span>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
