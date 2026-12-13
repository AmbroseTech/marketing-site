import { describe, expect, it } from "vitest";
import type { ModuleScores, ScanFinding } from "@proofbase/scanner";
import { estimateFixValueImpact } from "./report-analysis";

const scores: ModuleScores = { performance: 60, seo: 50, accessibility: 72, uiUx: 68, security: 65, content: 55 };
const finding: ScanFinding = {
  id: "speed", module: "performance", severity: "high", title: "Slow response", explanation: "Slow response.",
  whyItMatters: "Visitors wait.", fix: "Cache the response.", impactScore: 80, effort: "low", expectedScoreGain: 8
};
const context = { categorySlug: "saas", scores, overallScore: 60, domainAgeMonths: 12, monthlyVisitsEstimate: 4000, isOwnerVerified: false, hasSnippetData: false };

describe("fix-to-value estimate", () => {
  it("is deterministic and returns an explicitly estimated non-negative range", () => {
    const first = estimateFixValueImpact(finding, context);
    expect(first).toEqual(estimateFixValueImpact(finding, context));
    expect(first.label).toBe("Estimated");
    expect(first.scoreGain).toBeGreaterThan(0);
    expect(first.valueLow).toBeGreaterThanOrEqual(0);
    expect(first.valueHigh).toBeGreaterThanOrEqual(first.valueLow);
  });
});
