import { applyExpectedFix, type ModuleScores, type ScanFinding } from "@proofbase/scanner";
import { estimateValuation, type ValuationInput } from "@proofbase/valuation";

export type FixValueContext = Pick<ValuationInput, "categorySlug" | "domainAgeMonths" | "monthlyVisitsEstimate" | "isOwnerVerified" | "hasSnippetData"> & {
  scores: ModuleScores;
  overallScore: number;
};

export function estimateFixValueImpact(finding: ScanFinding, context: FixValueContext) {
  const beforeInput: ValuationInput = {
    ...context,
    qualityScore: context.overallScore,
    seoScore: context.scores.seo,
    securityScore: context.scores.security
  };
  const updated = applyExpectedFix(context.scores, finding);
  const afterInput: ValuationInput = {
    ...beforeInput,
    qualityScore: updated.overallScore,
    seoScore: updated.moduleScores.seo,
    securityScore: updated.moduleScores.security
  };
  const before = estimateValuation(beforeInput);
  const after = estimateValuation(afterInput);
  return {
    scoreGain: updated.scoreGain,
    valueLow: Math.max(0, after.lowUsd - before.lowUsd),
    valueHigh: Math.max(0, after.highUsd - before.highUsd),
    label: "Estimated" as const
  };
}
