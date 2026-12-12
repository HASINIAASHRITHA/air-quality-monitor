import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getAllNodesLive } from "@/lib/nodes-server";
import { NO_CACHE_HEADERS, readThingSpeakEnv } from "../_thingspeakEnv";

export async function GET() {
  await connection();
  const env = readThingSpeakEnv();

  try {
    const { response } = await getAllNodesLive(env);
    return NextResponse.json(response, { headers: NO_CACHE_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load nodes";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
