import { NextResponse } from "next/server";
import { seedSummary } from "@/lib/seed";

export async function GET() {
  return NextResponse.json({ ...seedSummary, demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false" });
}
