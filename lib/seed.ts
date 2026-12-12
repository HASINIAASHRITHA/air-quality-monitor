import { getAqiStatus } from "./aqi";

export type NodeReading = {
  id: number; name: string; location: string; aqi: number; pm25: number; pm10: number;
  temperature: number; humidity: number; co2: number; x: number; y: number;
};

export const seedNodes: NodeReading[] = [
  { id: 1, name: "Node 1", location: "Main Gate", aqi: 32, pm25: 18, pm10: 32, temperature: 24, humidity: 62, co2: 412, x: 18, y: 72 },
  { id: 2, name: "Node 2", location: "CSE Block", aqi: 48, pm25: 21, pm10: 38, temperature: 25, humidity: 60, co2: 430, x: 31, y: 29 },
  { id: 3, name: "Node 3", location: "Library", aqi: 76, pm25: 36, pm10: 57, temperature: 23, humidity: 58, co2: 468, x: 52, y: 35 },
  { id: 4, name: "Node 4", location: "Hostel", aqi: 28, pm25: 15, pm10: 27, temperature: 24, humidity: 64, co2: 405, x: 72, y: 25 },
  { id: 5, name: "Node 5", location: "Admin Block", aqi: 34, pm25: 19, pm10: 33, temperature: 24, humidity: 61, co2: 420, x: 43, y: 61 },
  { id: 6, name: "Node 6", location: "Workshops", aqi: 40, pm25: 20, pm10: 35, temperature: 26, humidity: 59, co2: 445, x: 67, y: 67 },
  { id: 7, name: "Node 7", location: "Playground", aqi: 52, pm25: 28, pm10: 44, temperature: 27, humidity: 57, co2: 398, x: 84, y: 74 },
  { id: 8, name: "Node 8", location: "Canteen", aqi: 118, pm25: 62, pm10: 94, temperature: 29, humidity: 55, co2: 520, x: 83, y: 44 },
];

export const seedTrend = [
  36,34,32,30,28,27,29,31,34,38,42,44,43,40,38,35,33,31,29,27,26,28,31,33,
  36,39,42,45,43,40,37,34,31,29,28,30,32,35,38,36,33,31,29,28,30,33,35,32,
].map((aqi, index) => {
  const totalMinutes = index * 30;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return { time: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`, aqi };
});

export const seedSummary = {
  aqi: 32, pm25: 18, pm10: 32, temperature: 24, humidity: 62, co2: 412,
  status: getAqiStatus(32), counts: { good: 6, moderate: 1, poor: 1 }, updatedSecondsAgo: 4,
};
