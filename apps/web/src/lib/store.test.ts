import { describe, expect, it } from "vitest";
import { buildInitialState } from "./store";

describe("initial platform state", () => {
  it("does not expose demo records when demo data is disabled", () => {
    const state = buildInitialState({ includeDemoData: false });

    expect(state.categories.length).toBeGreaterThan(0);
    expect(state.boostTiers.length).toBeGreaterThan(0);
    expect(state.users).toHaveLength(0);
    expect(state.sites).toHaveLength(0);
    expect(state.scans).toHaveLength(0);
    expect(state.listings).toHaveLength(0);
    expect(state.offers).toHaveLength(0);
    expect(state.applications).toHaveLength(0);
    expect(state.boosts).toHaveLength(0);
    expect(state.payments).toHaveLength(0);
    expect(state.abuseReports).toHaveLength(0);
    expect(state.auditLogs).toHaveLength(0);
  });
});