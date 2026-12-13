export type ConfidenceLevel = "low" | "medium" | "high";
export type DataLabel = "Estimated" | "Verified";

export interface ValuationInput {
  categorySlug: string;
  qualityScore: number;
  seoScore: number;
  securityScore: number;
  domainAgeMonths: number;
  monthlyVisitsEstimate: number;
  isOwnerVerified: boolean;
  hasSnippetData: boolean;
  annualRevenueUsd?: number;
  annualProfitUsd?: number;
  isRevenueVerified?: boolean;
  monthlyGrowthRate?: number;
}

export interface ValuationResult {
  lowUsd: number;
  midUsd: number;
  highUsd: number;
  confidence: ConfidenceLevel;
  label: DataLabel;
  revenueLabel: "Verified" | "Self-reported" | "None";
  method: "profit_multiple" | "revenue_multiple" | "traffic_proxy";
  disclaimer: string;
}

export interface ActiveUsersResult {
  monthlyActiveLow: number;
  monthlyActiveHigh: number;
  monthlyVisitsLow: number;
  monthlyVisitsHigh: number;
  confidence: ConfidenceLevel;
  label: DataLabel;
}

export const VALUATION_DISCLAIMER =
  "Automated estimate based on public signals and configurable heuristics, not an appraisal or a purchase offer.";

export const CATEGORY_REVENUE_PER_VISIT_USD: Record<string, number> = {
  saas: 0.14,
  fintech: 0.18,
  ai: 0.15,
  "e-commerce": 0.12,
  "developer-tools": 0.11,
  "real-estate": 0.1,
  health: 0.08,
  education: 0.07,
  travel: 0.07,
  jobs: 0.06,
  "crypto-and-web3": 0.09,
  fashion: 0.06,
  food: 0.05,
  "news-and-media": 0.03,
  sports: 0.03,
  games: 0.04,
  social: 0.03,
  entertainment: 0.03,
  "portfolio-and-blog": 0.02,
  other: 0.04
};

function roundToHundred(amount: number): number {
  if (amount < 500) return Math.max(100, Math.round(amount / 50) * 50);
  return Math.round(amount / 100) * 100;
}

export function estimateValuation(input: ValuationInput): ValuationResult {
  const qualityFactor = 0.65 + (Math.max(0, Math.min(100, input.qualityScore)) / 100) * 0.55;
  const seoFactor = 0.85 + (Math.max(0, Math.min(100, input.seoScore)) / 100) * 0.3;
  const techRiskFactor = input.securityScore < 50 ? 0.78 : input.securityScore < 75 ? 0.92 : 1.05;
  const ageFactor = Math.min(1.3, 0.75 + (Math.max(0, input.domainAgeMonths) / 36) * 0.45);
  const growthFactor = 1 + Math.max(-0.25, Math.min(0.4, input.monthlyGrowthRate ?? 0));

  const label: DataLabel = input.isOwnerVerified && input.hasSnippetData ? "Verified" : "Estimated";
  const hasFinancials =
    (typeof input.annualProfitUsd === "number" && input.annualProfitUsd > 0) ||
    (typeof input.annualRevenueUsd === "number" && input.annualRevenueUsd > 0);
  const revenueLabel: ValuationResult["revenueLabel"] = !hasFinancials
    ? "None"
    : input.isRevenueVerified
      ? "Verified"
      : "Self-reported";

  let confidence: ConfidenceLevel = "low";
  if (input.isOwnerVerified && (input.hasSnippetData || input.isRevenueVerified)) {
    confidence = "high";
  } else if (input.isOwnerVerified || hasFinancials || input.domainAgeMonths >= 18) {
    confidence = "medium";
  }

  if (typeof input.annualProfitUsd === "number" && input.annualProfitUsd > 0) {
    const baseMultiplier = qualityFactor * ageFactor * growthFactor * techRiskFactor;
    const lowMult = Math.max(1.8, Math.min(3.0, 2.0 * baseMultiplier));
    const midMult = Math.max(2.4, Math.min(3.8, 3.0 * baseMultiplier));
    const highMult = Math.max(3.0, Math.min(4.8, 4.0 * baseMultiplier));
    return {
      lowUsd: roundToHundred(input.annualProfitUsd * lowMult),
      midUsd: roundToHundred(input.annualProfitUsd * midMult),
      highUsd: roundToHundred(input.annualProfitUsd * highMult),
      confidence,
      label,
      revenueLabel,
      method: "profit_multiple",
      disclaimer: VALUATION_DISCLAIMER
    };
  }

  if (typeof input.annualRevenueUsd === "number" && input.annualRevenueUsd > 0) {
    const baseMultiplier = qualityFactor * ageFactor * growthFactor * techRiskFactor;
    const lowMult = Math.max(0.8, Math.min(1.6, 1.0 * baseMultiplier));
    const midMult = Math.max(1.4, Math.min(2.5, 2.0 * baseMultiplier));
    const highMult = Math.max(2.0, Math.min(3.5, 3.0 * baseMultiplier));
    return {
      lowUsd: roundToHundred(input.annualRevenueUsd * lowMult),
      midUsd: roundToHundred(input.annualRevenueUsd * midMult),
      highUsd: roundToHundred(input.annualRevenueUsd * highMult),
      confidence,
      label,
      revenueLabel,
      method: "revenue_multiple",
      disclaimer: VALUATION_DISCLAIMER
    };
  }

  const rpv = CATEGORY_REVENUE_PER_VISIT_USD[input.categorySlug] ?? CATEGORY_REVENUE_PER_VISIT_USD["other"]!;
  const monthlyProxyRevenue = Math.max(50, input.monthlyVisitsEstimate * rpv);
  const adjustedMonthly = monthlyProxyRevenue * qualityFactor * seoFactor * ageFactor * techRiskFactor;

  return {
    lowUsd: roundToHundred(adjustedMonthly * 24 * 0.8),
    midUsd: roundToHundred(adjustedMonthly * 30),
    highUsd: roundToHundred(adjustedMonthly * 36 * 1.2),
    confidence,
    label,
    revenueLabel,
    method: "traffic_proxy",
    disclaimer: VALUATION_DISCLAIMER
  };
}

export function estimateActiveUsers(params: {
  monthlyVisitsEstimate: number;
  isOwnerVerified: boolean;
  hasSnippetData: boolean;
}): ActiveUsersResult {
  const baseVisits = Math.max(100, Math.round(params.monthlyVisitsEstimate));
  const spread = params.hasSnippetData && params.isOwnerVerified ? 0.1 : 0.35;
  const visitsLow = Math.max(50, Math.round(baseVisits * (1 - spread)));
  const visitsHigh = Math.round(baseVisits * (1 + spread));

  return {
    monthlyActiveLow: Math.max(25, Math.round(visitsLow * 0.42)),
    monthlyActiveHigh: Math.max(50, Math.round(visitsHigh * 0.58)),
    monthlyVisitsLow: visitsLow,
    monthlyVisitsHigh: visitsHigh,
    confidence: params.isOwnerVerified && params.hasSnippetData ? "high" : "low",
    label: params.isOwnerVerified && params.hasSnippetData ? "Verified" : "Estimated"
  };
}
