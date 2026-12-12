import fs from "node:fs";
import path from "node:path";
import { getAqiFromPm25, getAqiStatus, type AqiStatus } from "./aqi";
import {
  FIELD_KEYWORD_MAP,
  NODES,
  type LiveNodeReading,
  type MetricKey,
  type NodeConfig,
  type NodeCounts,
  type NodeDetailApiResponse,
  type NodeDetailStats,
  type NodeHistoryPoint,
  type NodeMetricStats,
  type NodesApiResponse,
} from "./nodes";

export type ThingSpeakEnvConfig = {
  mode: "single" | "multi";
  defaultChannelId: string;
  defaultReadKey: string;
  nodeChannels: Record<number, { channelId: string; readKey: string }>;
};

type ThingSpeakChannelMeta = Record<string, unknown>;
type ThingSpeakFeed = Record<string, unknown> & { created_at?: string };

type ThingSpeakHistoryResponse = {
  channel?: ThingSpeakChannelMeta;
  feeds?: ThingSpeakFeed[];
};

type RawChannelPayload = {
  channel?: ThingSpeakChannelMeta;
  lastFeed: ThingSpeakFeed | null;
  feeds: ThingSpeakFeed[];
};

const STALE_THRESHOLD_MS = 5 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

const lastGoodChannelData = new Map<string, RawChannelPayload>();
let lastGoodNodesResponse: NodesApiResponse | null = null;
const lastGoodHistories = new Map<number, NodeHistoryPoint[]>();
const lastGoodNodeDetail = new Map<number, NodeDetailApiResponse>();

function checkPublicFileExists(relativePath: string): boolean {
  try {
    const clean = relativePath.replace(/^\/+/, "");
    return fs.existsSync(path.join(process.cwd(), "public", clean));
  } catch {
    return false;
  }
}

export function parseThingSpeakNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = parseFloat(String(value));
  return Number.isFinite(num) ? num : null;
}

function isConfiguredChannel(channelId: string, readKey: string): boolean {
  return (
    Boolean(channelId) &&
    channelId !== "PUT_YOUR_CHANNEL_ID_HERE" &&
    Boolean(readKey)
  );
}

export function buildAutoFieldMap(
  channel: ThingSpeakChannelMeta | undefined,
  explicitMap: Partial<Record<MetricKey, string>>
): Partial<Record<MetricKey, string>> {
  const map: Partial<Record<MetricKey, string>> = { ...explicitMap };
  if (Object.keys(explicitMap).length > 0 || !channel) {
    return map;
  }

  for (let i = 1; i <= 8; i++) {
    const fieldKey = `field${i}`;
    const rawName = channel[fieldKey];
    if (typeof rawName !== "string" || !rawName.trim()) continue;
    const normalized = rawName.trim().toLowerCase();

    for (const [keyword, metric] of Object.entries(FIELD_KEYWORD_MAP)) {
      if (normalized.includes(keyword.toLowerCase()) && !map[metric]) {
        map[metric] = fieldKey;
        break;
      }
    }
  }

  return map;
}

export function formatTimeLabel(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function parseFeedWithMap(
  feed: ThingSpeakFeed,
  fieldMap: Partial<Record<MetricKey, string>>
): Omit<NodeHistoryPoint, "time"> | null {
  if (!feed || typeof feed !== "object" || typeof feed.created_at !== "string") {
    return null;
  }

  const pm25 = fieldMap.pm25 ? parseThingSpeakNumber(feed[fieldMap.pm25]) : null;
  const pm10 = fieldMap.pm10 ? parseThingSpeakNumber(feed[fieldMap.pm10]) : null;
  const temperature = fieldMap.temperature
    ? parseThingSpeakNumber(feed[fieldMap.temperature])
    : null;
  const humidity = fieldMap.humidity
    ? parseThingSpeakNumber(feed[fieldMap.humidity])
    : null;
  const co2 = fieldMap.co2 ? parseThingSpeakNumber(feed[fieldMap.co2]) : null;
  const rawAqi = fieldMap.aqi ? parseThingSpeakNumber(feed[fieldMap.aqi]) : null;

  const allValuesNull =
    pm25 === null &&
    pm10 === null &&
    temperature === null &&
    humidity === null &&
    co2 === null &&
    rawAqi === null;

  if (allValuesNull) {
    return null;
  }

  const aqi =
    rawAqi !== null
      ? Math.round(rawAqi)
      : pm25 !== null
        ? getAqiFromPm25(pm25)
        : 0;

  return {
    createdAt: feed.created_at,
    aqi,
    pm25: pm25 !== null ? Math.round(pm25 * 10) / 10 : null,
    pm10: pm10 !== null ? Math.round(pm10 * 10) / 10 : null,
    temperature: temperature !== null ? Math.round(temperature * 10) / 10 : null,
    humidity: humidity !== null ? Math.round(humidity * 10) / 10 : null,
    co2: co2 !== null ? Math.round(co2) : null,
    demo: false,
    status: getAqiStatus(aqi),
  };
}

async function fetchRawChannel(
  channelId: string,
  readKey: string
): Promise<RawChannelPayload> {
  if (!isConfiguredChannel(channelId, readKey)) {
    throw new Error("ThingSpeak channel credentials not configured");
  }

  const encodedId = encodeURIComponent(channelId);
  const encodedKey = encodeURIComponent(readKey);
  const cacheKey = `${channelId}:${readKey}`;

  const lastUrl = `https://api.thingspeak.com/channels/${encodedId}/feeds/last.json?api_key=${encodedKey}`;
  const historyUrl = `https://api.thingspeak.com/channels/${encodedId}/feeds.json?api_key=${encodedKey}&results=500`;

  const [lastRes, historyRes] = await Promise.all([
    fetch(lastUrl, { cache: "no-store" }),
    fetch(historyUrl, { cache: "no-store" }),
  ]);

  if (!lastRes.ok || !historyRes.ok) {
    throw new Error(
      `ThingSpeak HTTP error: last=${lastRes.status}, history=${historyRes.status}`
    );
  }

  const lastJson = (await lastRes.json()) as ThingSpeakFeed | number;
  const historyJson = (await historyRes.json()) as
    | ThingSpeakHistoryResponse
    | number;

  if (
    typeof historyJson !== "object" ||
    historyJson === null ||
    !Array.isArray(historyJson.feeds)
  ) {
    throw new Error("Invalid ThingSpeak response");
  }

  const feeds = historyJson.feeds
    .filter((feed) => {
      if (!feed.created_at) return false;
      return !Number.isNaN(Date.parse(feed.created_at));
    })
    .sort((a, b) => Date.parse(a.created_at!) - Date.parse(b.created_at!));

  const lastFeed =
    typeof lastJson === "object" && lastJson !== null ? lastJson : null;

  const payload: RawChannelPayload = {
    channel: historyJson.channel,
    lastFeed,
    feeds,
  };
  lastGoodChannelData.set(cacheKey, payload);
  return payload;
}

function buildDemoNodeReading(
  config: NodeConfig,
  options?: { forceOffline?: boolean }
): LiveNodeReading {
  const nowIso = new Date().toISOString();
  const base = config.demoBaseline;
  const photoAvailable = checkPublicFileExists(config.photo);

  if (options?.forceOffline) {
    return {
      id: config.id,
      name: config.name,
      location: config.location,
      description: config.description,
      photo: config.photo,
      photoAvailable,
      position3D: config.position3D,
      mapPosition: config.mapPosition,
      x: config.mapPosition.x,
      y: config.mapPosition.y,
      aqi: base.aqi,
      pm25: base.pm25,
      pm10: base.pm10,
      temperature: base.temperature,
      humidity: base.humidity,
      co2: base.co2,
      status: "Offline",
      isLive: false,
      stale: true,
      updatedAt: nowIso,
    };
  }

  const delta = Math.floor(Math.random() * 5) - 2;
  const aqi = Math.max(1, base.aqi + delta);
  const pm25 = Math.max(1, Math.round((base.pm25 + delta * 0.5) * 10) / 10);
  const pm10 = Math.max(1, Math.round((base.pm10 + delta * 0.7) * 10) / 10);

  return {
    id: config.id,
    name: config.name,
    location: config.location,
    description: config.description,
    photo: config.photo,
    photoAvailable,
    position3D: config.position3D,
    mapPosition: config.mapPosition,
    x: config.mapPosition.x,
    y: config.mapPosition.y,
    aqi,
    pm25,
    pm10,
    temperature: base.temperature,
    humidity: base.humidity,
    co2: base.co2,
    status: getAqiStatus(aqi),
    isLive: false,
    stale: false,
    updatedAt: nowIso,
  };
}

function buildDemoHistoryForNode(
  config: NodeConfig,
  latestReading: LiveNodeReading
): NodeHistoryPoint[] {
  const now = Date.now();
  const points = 48;
  const base = config.demoBaseline;
  const history: NodeHistoryPoint[] = [];

  for (let i = 0; i < points; i++) {
    const ts = new Date(now - (points - 1 - i) * 30 * 60 * 1000);
    const wave = Math.round(Math.sin((i + config.id * 2) * 0.45) * 6);
    const isLast = i === points - 1;
    const aqi = isLast
      ? (latestReading.aqi ?? base.aqi)
      : Math.max(5, base.aqi + wave);
    const pm25 = isLast
      ? latestReading.pm25
      : Math.max(1, Math.round((base.pm25 + wave * 0.45) * 10) / 10);
    const pm10 = isLast
      ? latestReading.pm10
      : Math.max(1, Math.round((base.pm10 + wave * 0.6) * 10) / 10);
    const temperature = isLast
      ? latestReading.temperature
      : Math.round((base.temperature + Math.sin(i * 0.25) * 1.5) * 10) / 10;
    const humidity = isLast
      ? latestReading.humidity
      : Math.round(base.humidity - Math.sin(i * 0.25) * 3);
    const co2 = isLast ? latestReading.co2 : Math.round(base.co2 + wave * 2);

    history.push({
      createdAt: ts.toISOString(),
      time: formatTimeLabel(ts.toISOString()),
      aqi,
      pm25,
      pm10,
      temperature,
      humidity,
      co2,
      demo: true,
      status: getAqiStatus(aqi),
    });
  }

  return history;
}

function resolveNodeSource(
  config: NodeConfig,
  env: ThingSpeakEnvConfig
): {
  channelId: string;
  readKey: string;
  fieldMap: Partial<Record<MetricKey, string>>;
  shouldUseLive: boolean;
} {
  if (env.mode === "multi") {
    const perNode = env.nodeChannels[config.id];
    const channelId =
      perNode?.channelId ||
      config.thingspeak.channelId ||
      (config.id === 1 ? env.defaultChannelId : "");
    const readKey =
      perNode?.readKey ||
      config.thingspeak.readKey ||
      (config.id === 1 ? env.defaultReadKey : "");

    return {
      channelId,
      readKey,
      fieldMap: config.thingspeak.fieldMap,
      shouldUseLive: config.id === 1 || Boolean(channelId),
    };
  }

  const hasExplicitFields = Object.keys(config.thingspeak.fieldMap).length > 0;
  return {
    channelId: config.thingspeak.channelId || env.defaultChannelId,
    readKey: config.thingspeak.readKey || env.defaultReadKey,
    fieldMap: config.thingspeak.fieldMap,
    shouldUseLive: config.id === 1 || hasExplicitFields,
  };
}

function buildReadingFromRaw(
  config: NodeConfig,
  raw: RawChannelPayload,
  explicitFieldMap: Partial<Record<MetricKey, string>>,
  forceStale = false
): { reading: LiveNodeReading; history: NodeHistoryPoint[] } | null {
  const fieldMap = buildAutoFieldMap(raw.channel, explicitFieldMap);
  const photoAvailable = checkPublicFileExists(config.photo);

  const parsedAll: NodeHistoryPoint[] = [];
  for (const feed of raw.feeds) {
    const parsed = parseFeedWithMap(feed, fieldMap);
    if (!parsed) continue;
    parsedAll.push({
      ...parsed,
      time: formatTimeLabel(parsed.createdAt),
    });
  }

  parsedAll.sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
  );

  const now = Date.now();
  const cutoff24h = now - TWENTY_FOUR_HOURS_MS;
  const recent24h = parsedAll.filter(
    (pt) => Date.parse(pt.createdAt) >= cutoff24h
  );
  let history = recent24h.length > 0 ? recent24h : parsedAll.slice(-100);

  let latest = raw.lastFeed ? parseFeedWithMap(raw.lastFeed, fieldMap) : null;
  if (!latest && history.length > 0) {
    latest = history[history.length - 1];
  }

  if (!latest) return null;

  if (history.length === 0) {
    history = [
      {
        ...latest,
        time: formatTimeLabel(latest.createdAt),
      },
    ];
  }

  const latestTs = Date.parse(latest.createdAt);
  const isStale =
    forceStale || Number.isNaN(latestTs) || now - latestTs > STALE_THRESHOLD_MS;
  const status: AqiStatus = isStale ? "Offline" : getAqiStatus(latest.aqi);

  const reading: LiveNodeReading = {
    id: config.id,
    name: config.name,
    location: config.location,
    description: config.description,
    photo: config.photo,
    photoAvailable,
    position3D: config.position3D,
    mapPosition: config.mapPosition,
    x: config.mapPosition.x,
    y: config.mapPosition.y,
    aqi: latest.aqi,
    pm25: latest.pm25,
    pm10: latest.pm10,
    temperature: latest.temperature,
    humidity: latest.humidity,
    co2: latest.co2,
    status,
    isLive: true,
    stale: isStale,
    updatedAt: latest.createdAt,
  };

  return { reading, history };
}

export function computeNodeCounts(nodes: LiveNodeReading[]): NodeCounts {
  const counts: NodeCounts = {
    total: nodes.length,
    good: 0,
    moderate: 0,
    poor: 0,
    offline: 0,
  };

  for (const node of nodes) {
    if (node.status === "Good") counts.good += 1;
    else if (node.status === "Moderate") counts.moderate += 1;
    else if (node.status === "Poor") counts.poor += 1;
    else counts.offline += 1;
  }

  return counts;
}

function computeStatValues(
  values: Array<number | null>,
  decimals = 0
): { min: number | null; max: number | null; avg: number | null } {
  const valid = values.filter(
    (v): v is number => v !== null && Number.isFinite(v)
  );
  if (valid.length === 0) return { min: null, max: null, avg: null };
  const factor = 10 ** decimals;
  const min = Math.round(Math.min(...valid) * factor) / factor;
  const max = Math.round(Math.max(...valid) * factor) / factor;
  const avg =
    Math.round(
      (valid.reduce((sum, v) => sum + v, 0) / valid.length) * factor
    ) / factor;
  return { min, max, avg };
}

function findPointOneHourAgo(
  history: NodeHistoryPoint[],
  referenceIso: string
): NodeHistoryPoint | null {
  if (history.length === 0) return null;
  const refTs = Date.parse(referenceIso);
  if (Number.isNaN(refTs)) return history[0];
  const targetTs = refTs - ONE_HOUR_MS;

  let closest: NodeHistoryPoint | null = null;
  let minDiff = Infinity;
  for (const pt of history) {
    const ts = Date.parse(pt.createdAt);
    if (Number.isNaN(ts)) continue;
    const diff = Math.abs(ts - targetTs);
    if (diff < minDiff) {
      minDiff = diff;
      closest = pt;
    }
  }
  return closest;
}

function diffMetric(
  current: number | null,
  previous: number | null,
  decimals = 0
): number | null {
  if (current === null || previous === null) return null;
  const factor = 10 ** decimals;
  return Math.round((current - previous) * factor) / factor;
}

export function computeNodeStats(
  history: NodeHistoryPoint[],
  current?: LiveNodeReading
): NodeDetailStats {
  const aqiStats = computeStatValues(
    history.map((h) => h.aqi),
    0
  );
  const pm25Stats = computeStatValues(
    history.map((h) => h.pm25),
    1
  );
  const pm10Stats = computeStatValues(
    history.map((h) => h.pm10),
    1
  );
  const tempStats = computeStatValues(
    history.map((h) => h.temperature),
    1
  );
  const humStats = computeStatValues(
    history.map((h) => h.humidity),
    0
  );
  const co2Stats = computeStatValues(
    history.map((h) => h.co2),
    0
  );

  let peakPoint: NodeHistoryPoint | null = null;
  for (const pt of history) {
    if (!peakPoint || pt.aqi > peakPoint.aqi) {
      peakPoint = pt;
    }
  }

  let goodCount = 0;
  let moderateCount = 0;
  let poorCount = 0;
  for (const pt of history) {
    if (pt.status === "Good") goodCount += 1;
    else if (pt.status === "Moderate") moderateCount += 1;
    else if (pt.status === "Poor") poorCount += 1;
  }
  const totalPts = Math.max(1, goodCount + moderateCount + poorCount);

  const lastPt = history[history.length - 1];
  const refIso = current?.updatedAt ?? lastPt?.createdAt ?? "";
  const prev1h = refIso ? findPointOneHourAgo(history, refIso) : null;

  const trend1h: NodeMetricStats = {
    aqi: diffMetric(current?.aqi ?? lastPt?.aqi ?? null, prev1h?.aqi ?? null, 0),
    pm25: diffMetric(
      current?.pm25 ?? lastPt?.pm25 ?? null,
      prev1h?.pm25 ?? null,
      1
    ),
    pm10: diffMetric(
      current?.pm10 ?? lastPt?.pm10 ?? null,
      prev1h?.pm10 ?? null,
      1
    ),
    temperature: diffMetric(
      current?.temperature ?? lastPt?.temperature ?? null,
      prev1h?.temperature ?? null,
      1
    ),
    humidity: diffMetric(
      current?.humidity ?? lastPt?.humidity ?? null,
      prev1h?.humidity ?? null,
      0
    ),
    co2: diffMetric(current?.co2 ?? lastPt?.co2 ?? null, prev1h?.co2 ?? null, 0),
  };

  return {
    min: {
      aqi: aqiStats.min,
      pm25: pm25Stats.min,
      pm10: pm10Stats.min,
      temperature: tempStats.min,
      humidity: humStats.min,
      co2: co2Stats.min,
    },
    max: {
      aqi: aqiStats.max,
      pm25: pm25Stats.max,
      pm10: pm10Stats.max,
      temperature: tempStats.max,
      humidity: humStats.max,
      co2: co2Stats.max,
    },
    avg: {
      aqi: aqiStats.avg,
      pm25: pm25Stats.avg,
      pm10: pm10Stats.avg,
      temperature: tempStats.avg,
      humidity: humStats.avg,
      co2: co2Stats.avg,
    },
    peak: {
      aqi: peakPoint ? peakPoint.aqi : null,
      createdAt: peakPoint ? peakPoint.createdAt : null,
      time: peakPoint ? peakPoint.time : null,
    },
    trend1h,
    statusHours: {
      good: Math.round((goodCount / totalPts) * 24 * 10) / 10,
      moderate: Math.round((moderateCount / totalPts) * 24 * 10) / 10,
      poor: Math.round((poorCount / totalPts) * 24 * 10) / 10,
    },
  };
}

export async function getAllNodesLive(
  env: ThingSpeakEnvConfig
): Promise<{
  response: NodesApiResponse;
  histories: Map<number, NodeHistoryPoint[]>;
}> {
  const channelFetches = new Map<string, Promise<RawChannelPayload>>();
  const histories = new Map<number, NodeHistoryPoint[]>();
  const nodes: LiveNodeReading[] = [];

  for (const config of NODES) {
    const source = resolveNodeSource(config, env);

    if (!source.shouldUseLive) {
      const demo = buildDemoNodeReading(config);
      nodes.push(demo);
      histories.set(config.id, buildDemoHistoryForNode(config, demo));
      continue;
    }

    const cacheKey = `${source.channelId}:${source.readKey}`;
    if (!channelFetches.has(cacheKey)) {
      channelFetches.set(
        cacheKey,
        fetchRawChannel(source.channelId, source.readKey)
      );
    }

    try {
      const raw = await channelFetches.get(cacheKey)!;
      const parsed = buildReadingFromRaw(config, raw, source.fieldMap);
      if (parsed) {
        nodes.push(parsed.reading);
        histories.set(config.id, parsed.history);
        lastGoodHistories.set(config.id, parsed.history);
      } else {
        const offline = buildDemoNodeReading(config, { forceOffline: true });
        const fallbackHistory =
          lastGoodHistories.get(config.id) ??
          buildDemoHistoryForNode(config, offline);
        nodes.push(offline);
        histories.set(config.id, fallbackHistory);
      }
    } catch {
      const cachedRaw = lastGoodChannelData.get(cacheKey);
      const parsedCached = cachedRaw
        ? buildReadingFromRaw(config, cachedRaw, source.fieldMap, true)
        : null;

      if (parsedCached) {
        nodes.push(parsedCached.reading);
        histories.set(config.id, parsedCached.history);
        lastGoodHistories.set(config.id, parsedCached.history);
      } else {
        const prevNode = lastGoodNodesResponse?.nodes.find(
          (n) => n.id === config.id
        );
        if (prevNode) {
          const offlineNode = { ...prevNode, status: "Offline" as const, stale: true };
          const fallbackHistory =
            lastGoodHistories.get(config.id) ??
            buildDemoHistoryForNode(config, offlineNode);
          nodes.push(offlineNode);
          histories.set(config.id, fallbackHistory);
        } else {
          const offline = buildDemoNodeReading(config, { forceOffline: true });
          nodes.push(offline);
          histories.set(config.id, buildDemoHistoryForNode(config, offline));
        }
      }
    }
  }

  const node1 = nodes[0];
  const counts = computeNodeCounts(nodes);
  const anyLiveOffline = nodes.some((n) => n.isLive && n.stale);

  const response: NodesApiResponse = {
    updatedAt: node1?.updatedAt ?? new Date().toISOString(),
    stale: node1 ? node1.stale : anyLiveOffline,
    mode: env.mode,
    hasCampusGlb: checkPublicFileExists("models/campus.glb"),
    nodes,
    counts,
  };

  lastGoodNodesResponse = response;
  return { response, histories };
}

function attachCampusAverage(
  history: NodeHistoryPoint[],
  allNodes: LiveNodeReading[],
  allHistories: Map<number, NodeHistoryPoint[]>
): { enriched: NodeHistoryPoint[]; campusAvgAqi: number } {
  const validAqis = allNodes
    .map((n) => n.aqi)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const campusAvgAqi =
    validAqis.length > 0
      ? Math.round(validAqis.reduce((s, v) => s + v, 0) / validAqis.length)
      : 0;

  const otherLatestAvg =
    allHistories.size > 0
      ? Array.from(allHistories.values()).map((pts) => pts)
      : [];

  const enriched = history.map((pt, idx) => {
    const bucketValues: number[] = [];
    for (const nodePts of otherLatestAvg) {
      if (nodePts.length === 0) continue;
      const mappedIdx = Math.min(
        nodePts.length - 1,
        Math.round((idx / Math.max(1, history.length - 1)) * (nodePts.length - 1))
      );
      bucketValues.push(nodePts[mappedIdx].aqi);
    }
    const pointCampusAvg =
      bucketValues.length > 0
        ? Math.round(
            bucketValues.reduce((s, v) => s + v, 0) / bucketValues.length
          )
        : campusAvgAqi;

    return {
      ...pt,
      campusAvgAqi: pointCampusAvg,
    };
  });

  return { enriched, campusAvgAqi };
}

export async function getNodeDetailLive(
  nodeId: number,
  env: ThingSpeakEnvConfig
): Promise<NodeDetailApiResponse | null> {
  const config = NODES.find((n) => n.id === nodeId);
  if (!config) return null;

  try {
    const { response, histories } = await getAllNodesLive(env);
    const node = response.nodes.find((n) => n.id === nodeId);
    if (!node) return null;

    const rawHistory = histories.get(nodeId) ?? [];
    const { enriched, campusAvgAqi } = attachCampusAverage(
      rawHistory,
      response.nodes,
      histories
    );

    const detail: NodeDetailApiResponse = {
      updatedAt: node.updatedAt,
      stale: node.stale,
      demo: enriched.some((pt) => pt.demo),
      node,
      campusAvgAqi,
      history: enriched,
      stats: computeNodeStats(enriched, node),
    };

    lastGoodNodeDetail.set(nodeId, detail);
    return detail;
  } catch {
    const prevDetail = lastGoodNodeDetail.get(nodeId);
    if (prevDetail) {
      return {
        ...prevDetail,
        stale: true,
        node: {
          ...prevDetail.node,
          status: "Offline",
          stale: true,
        },
      };
    }

    const offline = buildDemoNodeReading(config, { forceOffline: true });
    const history = buildDemoHistoryForNode(config, offline);
    return {
      updatedAt: offline.updatedAt,
      stale: true,
      demo: true,
      node: offline,
      campusAvgAqi: offline.aqi ?? 0,
      history,
      stats: computeNodeStats(history, offline),
    };
  }
}
