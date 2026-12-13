import { describe, expect, it } from "vitest";
import { estimateActiveUsers, estimateValuation, VALUATION_DISCLAIMER } from "./index.js";

describe("Valuation engine", () => {
  it("uses profit multiples when annual profit is provided", () => {
    const res = estimateValuation({
      categorySlug: "saas",
      qualityScore: 90,
      seoScore: 88,
      securityScore: 92,
      domainAgeMonths: 36,
      monthlyVisitsEstimate: 25000,
      isOwnerVerified: true,
      hasSnippetData: true,
      annualProfitUsd: 50000,
      isRevenueVerified: true,
      monthlyGrowthRate: 0.12
    });

    expect(res.method).toBe("profit_multiple");
    expect(res.lowUsd).toBeLessThan(res.midUsd);
    expect(res.midUsd).toBeLessThan(res.highUsd);
    expect(res.confidence).toBe("high");
    expect(res.label).toBe("Verified");
    expect(res.revenueLabel).toBe("Verified");
    expect(res.disclaimer).toBe(VALUATION_DISCLAIMER);
  });

  it("uses revenue multiples and labels unverified financials as Self-reported", () => {
    const res = estimateValuation({
      categorySlug: "fintech",
      qualityScore: 82,
      seoScore: 80,
      securityScore: 78,
      domainAgeMonths: 18,
      monthlyVisitsEstimate: 18000,
      isOwnerVerified: true,
      hasSnippetData: false,
      annualRevenueUsd: 60000,
      isRevenueVerified: false
    });

    expect(res.method).toBe("revenue_multiple");
    expect(res.revenueLabel).toBe("Self-reported");
    expect(res.label).toBe("Estimated");
    expect(res.confidence).toBe("medium");
  });

  it("falls back to traffic proxy without financials and returns Estimated active user ranges", () => {
    const res = estimateValuation({
      categorySlug: "developer-tools",
      qualityScore: 75,
      seoScore: 70,
      securityScore: 45,
      domainAgeMonths: 8,
      monthlyVisitsEstimate: 10000,
      isOwnerVerified: false,
      hasSnippetData: false
    });

    expect(res.method).toBe("traffic_proxy");
    expect(res.confidence).toBe("low");
    expect(res.label).toBe("Estimated");
    expect(res.revenueLabel).toBe("None");

    const users = estimateActiveUsers({
      monthlyVisitsEstimate: 10000,
      isOwnerVerified: false,
      hasSnippetData: false
    });
    expect(users.label).toBe("Estimated");
    expect(users.monthlyActiveLow).toBeLessThan(users.monthlyActiveHigh);
    expect(users.monthlyVisitsLow).toBeLessThan(users.monthlyVisitsHigh);
  });
});
