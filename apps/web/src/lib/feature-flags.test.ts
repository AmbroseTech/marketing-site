import { describe, expect, it } from "vitest";
import { evaluateFeature, featureGuardResponse } from "./feature-flags";
import type { FeatureFlagRecord } from "./store";

function flag(key: string, mode: FeatureFlagRecord["mode"], allowlistEmails: string[] = []): FeatureFlagRecord {
  return { key, label: key, description: key, enabled: mode === "ON", mode, allowlistEmails, comingSoon: false, updatedBy: "test", updatedAt: "2026-12-13T00:00:00Z" };
}

describe("feature switches", () => {
  it("honors off, on, admins-only, and email allowlist modes", () => {
    const flags = [flag("chat", "OFF"), flag("boosts", "ON"), flag("admin_tool", "ADMINS_ONLY"), flag("pilot", "ALLOWLIST", ["Owner@Example.com"])];
    expect(evaluateFeature("chat", { role: "ADMIN" }, flags, {}).enabled).toBe(false);
    expect(evaluateFeature("boosts", { role: "USER" }, flags, {}).enabled).toBe(true);
    expect(evaluateFeature("admin_tool", { role: "USER" }, flags, {}).enabled).toBe(false);
    expect(evaluateFeature("admin_tool", { role: "ADMIN" }, flags, {}).enabled).toBe(true);
    expect(evaluateFeature("pilot", { email: "owner@example.com" }, flags, {}).enabled).toBe(true);
    expect(evaluateFeature("pilot", { email: "other@example.com" }, flags, {}).enabled).toBe(false);
  });

  it("lets an environment override force a flag off or on", () => {
    const flags = [flag("chat", "ON")];
    expect(evaluateFeature("chat", undefined, flags, { FEATURE_CHAT: "false" }).enabled).toBe(false);
    expect(evaluateFeature("chat", undefined, [flag("chat", "OFF")], { FEATURE_CHAT: "true" }).enabled).toBe(true);
  });

  it("turns dependent flags off when their parent is unavailable", () => {
    const flags = [flag("chat", "OFF"), flag("chat_voice_notes", "ON"), flag("calls_audio", "ON"), flag("calls_video", "ON")];
    const result = evaluateFeature("chat_voice_notes", { role: "ADMIN" }, flags, {});
    expect(result.enabled).toBe(false);
    expect(result.reason).toContain("Requires chat");
    expect(evaluateFeature("calls_video", undefined, flags, { FEATURE_CALLS_VIDEO: "true" }).enabled).toBe(false);
  });

  it("fails closed for unknown flags", () => {
    expect(evaluateFeature("unknown", undefined, [], {}).enabled).toBe(false);
    expect(featureGuardResponse("chat", { role: "USER" }, [flag("chat", "OFF")], {})?.status).toBe(404);
  });
});
