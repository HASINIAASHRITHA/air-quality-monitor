import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ ok: true, source: "ThingSpeak", demoMode: true, message: "No channels configured; demo data retained." });
}
