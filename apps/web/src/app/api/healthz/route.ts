import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: process.env.APP_NAME ?? "Proofbase",
    timestamp: new Date().toISOString()
  });
}
