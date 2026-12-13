import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    status: "ready",
    categoriesLoaded: store.categories.length,
    tiersLoaded: store.boostTiers.length,
    timestamp: new Date().toISOString()
  });
}
