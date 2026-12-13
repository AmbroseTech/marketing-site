import { getStore, type FeatureFlagRecord } from "./store";

export type FeatureMode = "OFF" | "ON" | "ADMINS_ONLY" | "ALLOWLIST";
export interface FeatureUser { role?: "USER" | "ADMIN"; email?: string | null; }
export interface FeatureDecision { enabled: boolean; reason?: string; mode: FeatureMode; comingSoon: boolean; }

export const FEATURE_DEPENDENCIES: Record<string, string[]> = {
  chat_attachments: ["chat"],
  chat_voice_notes: ["chat"],
  calls_audio: ["chat"],
  calls_video: ["calls_audio"],
  push_notifications: ["chat"]
};

function envOverride(key: string, env: Record<string, string | undefined>): boolean | undefined {
  const envKey = `FEATURE_${key.replaceAll(/[^a-zA-Z0-9]/g, "_").toUpperCase()}`;
  const value = env[envKey]?.trim().toLowerCase();
  if (value === "false" || value === "0" || value === "off") return false;
  if (value === "true" || value === "1" || value === "on") return true;
  return undefined;
}

function modeAllows(flag: FeatureFlagRecord, user?: FeatureUser, envValue?: boolean): boolean {
  if (envValue === false) return false;
  if (envValue === true) return true;
  switch (flag.mode) {
    case "OFF": return false;
    case "ON": return true;
    case "ADMINS_ONLY": return user?.role === "ADMIN";
    case "ALLOWLIST": return Boolean(user?.email && flag.allowlistEmails.some((email) => email.trim().toLowerCase() === user.email?.trim().toLowerCase()));
  }
}

export function evaluateFeature(
  key: string,
  user: FeatureUser | undefined,
  flags: FeatureFlagRecord[],
  env: Record<string, string | undefined> = process.env,
  visiting = new Set<string>()
): FeatureDecision {
  const flag = flags.find((item) => item.key === key);
  if (!flag) return { enabled: false, reason: "Feature flag is not configured.", mode: "OFF", comingSoon: false };
  if (visiting.has(key)) return { enabled: false, reason: "Feature dependency cycle detected.", mode: flag.mode, comingSoon: flag.comingSoon };
  const nextVisiting = new Set(visiting).add(key);
  for (const dependency of FEATURE_DEPENDENCIES[key] ?? []) {
    const parent = evaluateFeature(dependency, user, flags, env, nextVisiting);
    if (!parent.enabled) return { enabled: false, reason: `Requires ${dependency}, which is currently unavailable.`, mode: flag.mode, comingSoon: flag.comingSoon };
  }
  const override = envOverride(key, env);
  const enabled = modeAllows(flag, user, override);
  if (enabled) return { enabled: true, mode: flag.mode, comingSoon: flag.comingSoon };
  if (override === false) return { enabled: false, reason: "Disabled by environment override.", mode: flag.mode, comingSoon: flag.comingSoon };
  if (flag.mode === "ADMINS_ONLY") return { enabled: false, reason: "Available to admins only.", mode: flag.mode, comingSoon: flag.comingSoon };
  if (flag.mode === "ALLOWLIST") return { enabled: false, reason: "This account is not on the feature allowlist.", mode: flag.mode, comingSoon: flag.comingSoon };
  return { enabled: false, reason: "Feature is turned off.", mode: flag.mode, comingSoon: flag.comingSoon };
}

export function isFeatureEnabled(key: string, user?: FeatureUser): boolean {
  return evaluateFeature(key, user, getStore().featureFlags).enabled;
}

export function featureGuardResponse(key: string, user?: FeatureUser, flags = getStore().featureFlags, env: Record<string, string | undefined> = process.env): Response | null {
  return evaluateFeature(key, user, flags, env).enabled ? null : new Response("Not found", { status: 404 });
}
