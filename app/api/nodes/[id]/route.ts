import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getNodeDetailLive } from "@/lib/nodes-server";
import { NO_CACHE_HEADERS, readThingSpeakEnv } from "../../_thingspeakEnv";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();
  const { id } = await params;
  const nodeId = Number(id);

  if (!Number.isInteger(nodeId) || nodeId < 1 || nodeId > 9) {
    return NextResponse.json(
      { error: "Node not found" },
      { status: 404, headers: NO_CACHE_HEADERS }
    );
  }

  const env = readThingSpeakEnv();

  try {
    const detail = await getNodeDetailLive(nodeId, env);
    if (!detail) {
      return NextResponse.json(
        { error: "Node not found" },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }
    return NextResponse.json(detail, { headers: NO_CACHE_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load node";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
