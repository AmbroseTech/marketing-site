import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { appendAuditLog, getStore } from "@/lib/store";

const ToggleFlagSchema = z.object({
  key: z.string().min(1),
  enabled: z.boolean()
});

export async function PATCH(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ToggleFlagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feature flag payload." }, { status: 400 });
  }

  const store = getStore();
  const flag = store.featureFlags.find((f) => f.key === parsed.data.key);
  if (!flag) {
    return NextResponse.json({ error: "Feature flag not found." }, { status: 404 });
  }

  flag.enabled = parsed.data.enabled;
  appendAuditLog(
    admin.email,
    "feature_flag.toggled",
    flag.key,
    `Feature flag "${flag.label}" set to ${flag.enabled ? "ENABLED" : "DISABLED"}.`
  );

  return NextResponse.json({ flag });
}
