import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { FEATURE_DEPENDENCIES, evaluateFeature } from "@/lib/feature-flags";
import { appendAuditLog, getStore } from "@/lib/store";

const modeSchema = z.enum(["OFF", "ON", "ADMINS_ONLY", "ALLOWLIST"]);
const ToggleFlagSchema = z.object({
  key: z.string().min(1),
  enabled: z.boolean().optional(),
  mode: modeSchema.optional(),
  allowlistEmails: z.array(z.string().email()).optional(),
  comingSoon: z.boolean().optional()
}).refine((value) => value.enabled !== undefined || value.mode !== undefined || value.allowlistEmails !== undefined || value.comingSoon !== undefined);

function disableDependents(parentKey: string, store: ReturnType<typeof getStore>, adminEmail: string, visited = new Set<string>()) {
  if (visited.has(parentKey)) return;
  visited.add(parentKey);
  for (const [childKey, dependencies] of Object.entries(FEATURE_DEPENDENCIES)) {
    if (!dependencies.includes(parentKey)) continue;
    const child = store.featureFlags.find((item) => item.key === childKey);
    if (child && child.mode !== "OFF") {
      const oldMode = child.mode;
      child.mode = "OFF";
      child.enabled = false;
      child.updatedBy = adminEmail;
      child.updatedAt = new Date().toISOString();
      appendAuditLog(adminEmail, "feature_flag.dependent_disabled", child.key, `${parentKey} was turned off; dependent ${child.key} changed from ${oldMode} to OFF.`);
    }
    disableDependents(childKey, store, adminEmail, visited);
  }
}

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const store = getStore();
  return NextResponse.json({
    flags: store.featureFlags.map((flag) => ({
      ...flag,
      effectiveForAdmin: evaluateFeature(flag.key, admin, store.featureFlags).enabled,
      dependencies: FEATURE_DEPENDENCIES[flag.key] ?? [],
      interestCount: store.featureInterests.filter((interest) => interest.flagKey === flag.key).length
    })),
    history: store.auditLogs.filter((item) => item.action === "feature_flag.changed" || item.action === "feature_flag.dependent_disabled").slice(0, 100)
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = ToggleFlagSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid feature flag payload." }, { status: 400 });

  const store = getStore();
  const flag = store.featureFlags.find((item) => item.key === parsed.data.key);
  if (!flag) return NextResponse.json({ error: "Feature flag not found." }, { status: 404 });
  const nextMode = parsed.data.mode ?? (parsed.data.enabled === undefined ? flag.mode : parsed.data.enabled ? "ON" : "OFF");
  const nextAllowlist = parsed.data.allowlistEmails?.map((email) => email.trim().toLowerCase()) ?? flag.allowlistEmails;
  const enabling = nextMode !== "OFF";

  if (enabling) {
    for (const dependencyKey of FEATURE_DEPENDENCIES[flag.key] ?? []) {
      const dependency = store.featureFlags.find((item) => item.key === dependencyKey);
      const decision = evaluateFeature(dependencyKey, admin, store.featureFlags);
      if (!dependency || dependency.mode === "OFF" || !decision.enabled) {
        return NextResponse.json({ error: `Cannot enable ${flag.label}: ${dependencyKey} is currently off or unavailable.` }, { status: 409 });
      }
    }
  }

  const oldValue = `${flag.mode}; allowlist=${flag.allowlistEmails.join(",")}; comingSoon=${flag.comingSoon}`;
  flag.mode = nextMode;
  flag.enabled = nextMode !== "OFF";
  flag.allowlistEmails = nextMode === "ALLOWLIST" ? nextAllowlist : flag.allowlistEmails;
  if (parsed.data.comingSoon !== undefined) flag.comingSoon = parsed.data.comingSoon;
  flag.updatedBy = admin.email;
  flag.updatedAt = new Date().toISOString();
  const newValue = `${flag.mode}; allowlist=${flag.allowlistEmails.join(",")}; comingSoon=${flag.comingSoon}`;
  appendAuditLog(admin.email, "feature_flag.changed", flag.key, `Changed ${flag.label}: ${oldValue} → ${newValue}.`);

  if (nextMode === "OFF") disableDependents(flag.key, store, admin.email);

  return NextResponse.json({ flag });
}
