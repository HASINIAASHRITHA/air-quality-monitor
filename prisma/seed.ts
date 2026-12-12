import { seedNodes } from "../lib/seed";

async function main() {
  for (const node of seedNodes) {
    console.log(`Seeded ${node.name}: ${node.location}, AQI ${node.aqi}`);
  }
}

main();
