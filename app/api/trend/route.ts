import { NextResponse } from "next/server";
import { seedTrend } from "@/lib/seed";

export async function GET(request: Request) {
  const hours = Number(new URL(request.url).searchParams.get("hours") ?? "24");
  return NextResponse.json({ hours, trend: seedTrend.slice(-Math.min(hours, 24)) });
}
