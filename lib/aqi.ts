export type AqiStatus = "Good" | "Moderate" | "Poor" | "Offline";

export function getAqiStatus(aqi: number): Exclude<AqiStatus, "Offline"> {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  return "Poor";
}

export function statusColor(status: AqiStatus): string {
  switch (status) {
    case "Good":
      return "#22C55E";
    case "Moderate":
      return "#FACC15";
    case "Poor":
      return "#EF4444";
    case "Offline":
      return "#94A3B8";
  }
}

/**
 * Compute US EPA AQI from 24-hour PM2.5 concentration (µg/m³).
 * Truncates PM2.5 to 0.1 µg/m³ per EPA Technical Assistance Document.
 */
export function getAqiFromPm25(pm25: number): number {
  if (!Number.isFinite(pm25) || pm25 <= 0) return 0;
  const c = Math.floor(pm25 * 10) / 10;

  const breakpoints = [
    [0.0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500],
  ] as const;

  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (c >= cLow && c <= cHigh) {
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (c - cLow) + iLow);
    }
  }

  return c > 500.4 ? 500 : 0;
}
