import { describe, expect, it } from "vitest";
import { applyExpectedFix, assessBuyerReadiness, buildSevenDayPlan, createSiteDna, getSiteArchetype, makeVerdict } from "./report-insights.js";
import type { ModuleScores, ScanFinding } from "./scoring.js";

const scores: ModuleScores = { performance: 84, seo: 42, accessibility: 77, uiUx: 86, security: 72, content: 80 };
const finding: ScanFinding = {
  id: "seo-title", module: "seo", severity: "high", title: "Missing title", explanation: "A title was not found.",
  whyItMatters: "Search previews need titles.", fix: "Add a descriptive title.", impactScore: 80, effort: "low", expectedScoreGain: 7,
  evidence: { url: "https://example.test" }
};

describe("report insights", () => {
  it("assigns an archetype and verdict deterministically", () => {
    expect(getSiteArchetype(scores).id).toBe("pretty-ghost");
    expect(makeVerdict(scores, getSiteArchetype(scores))).toContain("search visibility");
  });

  it("creates a stable DNA fingerprint that varies with category or score", () => {
    expect(createSiteDna(scores, "saas", "alpha.test")).toEqual(createSiteDna(scores, "saas", "alpha.test"));
    expect(createSiteDna(scores, "saas", "alpha.test").seed).not.toBe(createSiteDna(scores, "news", "alpha.test").seed);
    expect(createSiteDna(scores, "saas", "alpha.test").seed).not.toBe(createSiteDna(scores, "saas", "beta.test").seed);
  });

  it("makes a seven-day plan ordered from the supplied priorities", () => {
    const plan = buildSevenDayPlan([finding, { ...finding, id: "security", effort: "high" }, { ...finding, id: "content" }]);
    expect(plan.map((item) => item.day)).toEqual([1, 1, 1]);
    expect(plan[0]?.payoffPerMinute).toBeGreaterThan(plan[1]?.payoffPerMinute ?? 0);
  });

  it("estimates the same score change for the same finding and score inputs", () => {
    expect(applyExpectedFix(scores, finding)).toEqual(applyExpectedFix(scores, finding));
    expect(applyExpectedFix(scores, finding).scoreGain).toBeGreaterThan(0);
  });

  it("keeps buyer readiness evidence explicit when pages were not crawled", () => {
    const result = assessBuyerReadiness({ scores, verified: false, hasAnalytics: false, hasPrivacyPage: null, hasContactPage: null, wordCount: 120, techStack: ["Next.js"] });
    expect(result.missingItems.some((item) => item.evidence === "Other pages were not crawled.")).toBe(true);
    expect(result.score).toBeLessThan(100);
  });
});
