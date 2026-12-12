import type { AqiStatus } from "./aqi";

export type MetricKey =
  | "pm25"
  | "pm10"
  | "temperature"
  | "humidity"
  | "co2"
  | "aqi";

/**
 * Case-insensitive keyword map for auto-matching ThingSpeak channel.field1..field8 names.
 */
export const FIELD_KEYWORD_MAP: Record<string, MetricKey> = {
  "pm2.5": "pm25",
  pm25: "pm25",
  pm10: "pm10",
  temp: "temperature",
  hum: "humidity",
  co2: "co2",
  aqi: "aqi",
};

export type NodeThingSpeakConfig = {
  channelId: string | null;
  readKey: string | null;
  /**
   * Optional explicit field mapping for "single" NODE_MODE (e.g. { pm25: "field1", pm10: "field2" }).
   * Leave empty `{}` for Node 1 to auto-map channel.field1..field8 by keyword.
   * For Nodes 2-9 in "single" mode, set explicit fields here when sharing one channel.
   */
  fieldMap: Partial<Record<MetricKey, string>>;
};

export type NodeConfig = {
  id: number;
  name: string;
  location: string;
  description: string;
  photo: string;
  position3D: [number, number, number];
  mapPosition: { x: number; y: number };
  thingspeak: NodeThingSpeakConfig;
  /** Baseline demo metrics used only when a node has no configured ThingSpeak channel yet. */
  demoBaseline: {
    aqi: number;
    pm25: number;
    pm10: number;
    temperature: number;
    humidity: number;
    co2: number;
  };
};

export const NODES: NodeConfig[] = [
  {
    id: 1,
    name: "Node 1",
    location: "Main Gate",
    description:
      "Primary campus entrance monitoring roadside vehicle emissions and incoming ambient air.",
    photo: "/nodes/node-1.jpg",
    position3D: [-6.8, 0, 1.6],
    mapPosition: { x: 15, y: 62 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 32,
      pm25: 18,
      pm10: 32,
      temperature: 24,
      humidity: 62,
      co2: 412,
    },
  },
  {
    id: 2,
    name: "Node 2",
    location: "CSE Block",
    description:
      "Academic wing courtyard sensor tracking outdoor air quality near the Computer Science labs.",
    photo: "/nodes/node-2.jpg",
    position3D: [-4.4, 0, -3.2],
    mapPosition: { x: 26, y: 22 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 48,
      pm25: 21,
      pm10: 38,
      temperature: 25,
      humidity: 60,
      co2: 430,
    },
  },
  {
    id: 3,
    name: "Node 3",
    location: "Library",
    description:
      "Central study plaza node monitoring particulate levels and microclimate outside the library.",
    photo: "/nodes/node-3.jpg",
    position3D: [-0.8, 0, -2.4],
    mapPosition: { x: 45, y: 28 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 76,
      pm25: 36,
      pm10: 57,
      temperature: 23,
      humidity: 58,
      co2: 468,
    },
  },
  {
    id: 4,
    name: "Node 4",
    location: "Hostel",
    description:
      "Residential zone sensor monitoring overnight and morning air quality for student hostels.",
    photo: "/nodes/node-4.jpg",
    position3D: [3.5, 0, -3.4],
    mapPosition: { x: 68, y: 20 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 28,
      pm25: 15,
      pm10: 27,
      temperature: 24,
      humidity: 64,
      co2: 405,
    },
  },
  {
    id: 5,
    name: "Node 5",
    location: "Admin Block",
    description:
      "Central administrative quadrangle sensor tracking baseline campus air quality and CO₂.",
    photo: "/nodes/node-5.jpg",
    position3D: [-2.8, 0, 1.3],
    mapPosition: { x: 35, y: 60 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 34,
      pm25: 19,
      pm10: 33,
      temperature: 24,
      humidity: 61,
      co2: 420,
    },
  },
  {
    id: 6,
    name: "Node 6",
    location: "Workshops",
    description:
      "Engineering workshop perimeter monitor watching dust and coarse PM10 particulate spikes.",
    photo: "/nodes/node-6.jpg",
    position3D: [7.6, 0, -2.1],
    mapPosition: { x: 90, y: 30 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 40,
      pm25: 20,
      pm10: 35,
      temperature: 26,
      humidity: 59,
      co2: 445,
    },
  },
  {
    id: 7,
    name: "Node 7",
    location: "Playground",
    description:
      "Sports ground athletic track sensor advising safe outdoor exercise and recreation windows.",
    photo: "/nodes/node-7.jpg",
    position3D: [5.2, 0, 1.6],
    mapPosition: { x: 78, y: 60 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 52,
      pm25: 28,
      pm10: 44,
      temperature: 27,
      humidity: 57,
      co2: 398,
    },
  },
  {
    id: 8,
    name: "Node 8",
    location: "Canteen",
    description:
      "High-footfall dining area monitor tracking cooking smoke, PM2.5, and peak-hour CO₂.",
    photo: "/nodes/node-8.jpg",
    position3D: [1.4, 0, 1.4],
    mapPosition: { x: 57, y: 62 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 118,
      pm25: 62,
      pm10: 94,
      temperature: 29,
      humidity: 55,
      co2: 520,
    },
  },
  {
    id: 9,
    name: "Node 9",
    location: "Parking",
    description:
      "Campus parking lot sensor tracking idling exhaust emissions, PM2.5, and peak arrival traffic.",
    photo: "/nodes/node-9.jpg",
    position3D: [-0.2, 0, 3.9],
    mapPosition: { x: 49, y: 80 },
    thingspeak: {
      channelId: null,
      readKey: null,
      fieldMap: {},
    },
    demoBaseline: {
      aqi: 46,
      pm25: 22,
      pm10: 41,
      temperature: 25,
      humidity: 58,
      co2: 438,
    },
  },
];

export type NodeCounts = {
  total: number;
  good: number;
  moderate: number;
  poor: number;
  offline: number;
};

export type LiveNodeReading = {
  id: number;
  name: string;
  location: string;
  description: string;
  photo: string;
  photoAvailable: boolean;
  position3D: [number, number, number];
  mapPosition: { x: number; y: number };
  /** Compatibility aliases */
  x: number;
  y: number;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  temperature: number | null;
  humidity: number | null;
  co2: number | null;
  status: AqiStatus;
  isLive: boolean;
  stale: boolean;
  updatedAt: string;
};

export type NodeHistoryPoint = {
  createdAt: string;
  time: string;
  aqi: number;
  pm25: number | null;
  pm10: number | null;
  temperature: number | null;
  humidity: number | null;
  co2: number | null;
  campusAvgAqi?: number;
  demo?: boolean;
  status: AqiStatus;
};

export type NodeMetricStats = {
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  temperature: number | null;
  humidity: number | null;
  co2: number | null;
};

export type NodeDetailStats = {
  min: NodeMetricStats;
  max: NodeMetricStats;
  avg: NodeMetricStats;
  peak: {
    aqi: number | null;
    createdAt: string | null;
    time: string | null;
  };
  trend1h: NodeMetricStats;
  statusHours: {
    good: number;
    moderate: number;
    poor: number;
  };
};

export type NodesApiResponse = {
  updatedAt: string;
  stale: boolean;
  mode: "single" | "multi";
  hasCampusGlb: boolean;
  nodes: LiveNodeReading[];
  counts: NodeCounts;
};

export type NodeDetailApiResponse = {
  updatedAt: string;
  stale: boolean;
  demo?: boolean;
  node: LiveNodeReading;
  campusAvgAqi: number;
  history: NodeHistoryPoint[];
  stats: NodeDetailStats;
};
