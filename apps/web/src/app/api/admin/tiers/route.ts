import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { appendAuditLog, getStore } from "@/lib/store";

const UpdateTierSchema = z.object({
  id: z.string().min(1),
  durationDays: z.number().int().min(1).max(90),
  rotationWeight: z.number().int().min(1).max(20),
  placements: z.string().min(5).max(300),
  isActive: z.boolean()
});

export async function PATCH(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateTierSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid boost tier configuration." }, { status: 400 });
  }

  const store = getStore();
  const tier = store.boostTiers.find((t) => t.id === parsed.data.id);
  if (!tier) {
    return NextResponse.json({ error: "Tier not found." }, { status: 404 });
  }

  tier.durationDays = parsed.data.durationDays;
  tier.rotationWeight = parsed.data.rotationWeight;
  tier.placements = parsed.data.placements;
  tier.isActive = parsed.data.isActive;

  appendAuditLog(
    admin.email,
    "boost_tier.updated",
    tier.name,
    `Updated ${tier.name} tier (${tier.durationDays}d, weight ${tier.rotationWeight}, active=${tier.isActive}).`
  );

  return NextResponse.json({ tier });
}
