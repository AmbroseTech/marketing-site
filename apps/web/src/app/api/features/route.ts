import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { evaluateFeature } from "@/lib/feature-flags";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  const store = getStore();
  const flags = Object.fromEntries(store.featureFlags.map((flag) => {
    const decision = evaluateFeature(flag.key, user ?? undefined, store.featureFlags);
    return [flag.key, { ...decision, key: flag.key, label: flag.label, description: flag.description }];
  }));
  return NextResponse.json({ flags }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
