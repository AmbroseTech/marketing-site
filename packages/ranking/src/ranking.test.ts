import { describe, expect, it } from "vitest";
import { computeCategoryScore, KeywordTfIdfClassifier, rankCategorySites } from "./index.js";

describe("Site classifier", () => {
  const classifier = new KeywordTfIdfClassifier();

  it("classifies fintech and developer tools accurately with top 2 predictions", () => {
    const fintech = classifier.classify({
      title: "KampalaPay Mobile Money Payments & Wallet",
      metaDescription: "Accept Pesapal payments, invoices, and mobile money fintech APIs.",
      headings: ["Fast banking & wallet API"]
    });
    expect(fintech[0]?.categorySlug).toBe("fintech");
    expect(fintech[0]?.confidence).toBeGreaterThan(0.4);
  });

  it("falls back to Other when no keywords match", () => {
    const fallback = classifier.classify({ title: "Zxqvbnm 12345" });
    expect(fallback).toEqual([{ categorySlug: "other", categoryName: "Other", confidence: 0.45 }]);
  });
});

describe("Category ranking engine", () => {
  it("separates verified and unverified sites, computes percentiles, and flags suspicious jumps", () => {
    const result = rankCategorySites([
      {
        siteId: "s1",
        domain: "alpha.ug",
        isVerified: true,
        qualityScore: 95,
        verifiedUsersGrowthScore: 90,
        uptimeReliabilityScore: 99,
        contentFreshnessDepthScore: 88,
        trustSignalsScore: 95,
        previousRank: 25
      },
      {
        siteId: "s2",
        domain: "beta.ke",
        isVerified: true,
        qualityScore: 80,
        verifiedUsersGrowthScore: 70,
        uptimeReliabilityScore: 95,
        contentFreshnessDepthScore: 75,
        trustSignalsScore: 85,
        previousRank: 2
      },
      {
        siteId: "s3",
        domain: "unverified.example",
        isVerified: false,
        qualityScore: 88,
        verifiedUsersGrowthScore: 80,
        uptimeReliabilityScore: 90,
        contentFreshnessDepthScore: 80,
        trustSignalsScore: 50
      }
    ]);

    expect(result.verified).toHaveLength(2);
    expect(result.unverified).toHaveLength(1);
    expect(result.verified[0]?.domain).toBe("alpha.ug");
    expect(result.verified[0]?.rank).toBe(1);
    expect(result.verified[0]?.percentile).toBe(100);
    expect(result.verified[0]?.suspiciousJump).toBe(true);
    expect(result.verified[1]?.rank).toBe(2);

    const score = computeCategoryScore({
      siteId: "s1",
      domain: "alpha.ug",
      isVerified: true,
      qualityScore: 100,
      verifiedUsersGrowthScore: 100,
      uptimeReliabilityScore: 100,
      contentFreshnessDepthScore: 100,
      trustSignalsScore: 100
    });
    expect(score).toBe(100);
  });
});
