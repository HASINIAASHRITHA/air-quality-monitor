import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getAqiStatus } from "@/lib/aqi";
import { getAllNodesLive } from "@/lib/nodes-server";
import { NO_CACHE_HEADERS, readThingSpeakEnv } from "../_thingspeakEnv";

function roundAvg(values: Array<number | null>, decimals = 0): number | null {
  const valid = values.filter(
    (v): v is number => v !== null && Number.isFinite(v)
  );
  if (valid.length === 0) return null;
  const avg = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  const factor = 10 ** decimals;
  return Math.round(avg * factor) / factor;
}

export async function GET() {
  await connection();
  const env = readThingSpeakEnv();

  const { response, histories } = await getAllNodesLive(env);
  const nodes = response.nodes;
  const node1 = nodes[0];
  const node1History = histories.get(1) ?? [];

  const liveNodes = nodes.filter((n) => n.isLive);
  const metricSource = liveNodes.length > 0 ? liveNodes : [node1];

  const avgAqi = roundAvg(metricSource.map((n) => n.aqi), 0) ?? 0;
  const overallStatus =
    node1?.isLive && node1.stale ? "Offline" : getAqiStatus(avgAqi);

  const latest = {
    createdAt: node1?.updatedAt ?? response.updatedAt,
    aqi: node1?.aqi ?? 0,
    pm25: node1?.pm25 ?? null,
    pm10: node1?.pm10 ?? null,
    temperature: node1?.temperature ?? null,
    humidity: node1?.humidity ?? null,
    co2: node1?.co2 ?? null,
    status: node1?.status ?? overallStatus,
  };

  return NextResponse.json(
    {
      updatedAt: response.updatedAt,
      stale: response.stale,
      demo: node1History.some((pt) => Boolean(pt.demo)),
      latest,
      history: node1History,
      nodes,
      summary: {
        avgAqi,
        avgPm25: roundAvg(metricSource.map((n) => n.pm25), 1),
        avgPm10: roundAvg(metricSource.map((n) => n.pm10), 1),
        temperature: roundAvg(metricSource.map((n) => n.temperature), 1),
        humidity: roundAvg(metricSource.map((n) => n.humidity), 0),
        co2: roundAvg(metricSource.map((n) => n.co2), 0),
        overallStatus,
        counts: response.counts,
      },
    },
    { headers: NO_CACHE_HEADERS }
  );
}
