import type { ThingSpeakEnvConfig } from "@/lib/nodes-server";

export const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export function readThingSpeakEnv(): ThingSpeakEnvConfig {
  const mode = process.env.NODE_MODE === "multi" ? "multi" : "single";
  const defaultChannelId = process.env.THINGSPEAK_CHANNEL_ID?.trim() ?? "";
  const defaultReadKey = process.env.THINGSPEAK_READ_KEY?.trim() ?? "";

  const nodeChannels: Record<number, { channelId: string; readKey: string }> = {};
  for (let i = 1; i <= 9; i++) {
    const channelId = process.env[`NODE_${i}_CHANNEL`]?.trim() ?? "";
    const readKey = process.env[`NODE_${i}_KEY`]?.trim() ?? "";
    if (channelId) {
      nodeChannels[i] = {
        channelId,
        readKey: readKey || defaultReadKey,
      };
    }
  }

  return {
    mode,
    defaultChannelId,
    defaultReadKey,
    nodeChannels,
  };
}
