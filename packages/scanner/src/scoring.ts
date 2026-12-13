export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type Effort = "low" | "medium" | "high";

export interface ScanFinding {
  id: string;
  module: "performance" | "seo" | "accessibility" | "uiUx" | "bugs" | "security" | "content" | "tech";
  severity: Severity;
  title: string;
  explanation: string;
  whyItMatters: string;
  fix: string;
  impactScore: number;
  effort: Effort;
  expectedScoreGain: number;
  evidence?: Record<string, string | number | boolean>;
}

export interface ModuleScores {
  performance: number;
  seo: number;
  accessibility: number;
  uiUx: number;
  security: number;
  content: number;
}

export const DEFAULT_SCORE_WEIGHTS: Record<keyof ModuleScores, number> = {
  performance: 0.22,
  seo: 0.18,
  accessibility: 0.15,
  uiUx: 0.15,
  security: 0.18,
  content: 0.12
};

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeOverallScore(
  scores: ModuleScores,
  weights: Record<keyof ModuleScores, number> = DEFAULT_SCORE_WEIGHTS
): number {
  let weighted = 0;
  let totalWeight = 0;
  for (const key of Object.keys(weights) as Array<keyof ModuleScores>) {
    const w = weights[key];
    weighted += clampScore(scores[key]) * w;
    totalWeight += w;
  }
  if (totalWeight <= 0) return 0;
  return clampScore(weighted / totalWeight);
}

const EFFORT_DIVISOR: Record<Effort, number> = {
  low: 1,
  medium: 1.6,
  high: 2.5
};

const SEVERITY_BOOST: Record<Severity, number> = {
  critical: 25,
  high: 16,
  medium: 9,
  low: 4,
  info: 1
};

export function rankTopFixes(findings: ScanFinding[], limit = 20): Array<ScanFinding & { priorityRank: number }> {
  const scored = [...findings]
    .filter((f) => f.severity !== "info")
    .sort((a, b) => {
      const ratioA = (a.impactScore + SEVERITY_BOOST[a.severity]) / EFFORT_DIVISOR[a.effort];
      const ratioB = (b.impactScore + SEVERITY_BOOST[b.severity]) / EFFORT_DIVISOR[b.effort];
      return ratioB - ratioA;
    });

  return scored.slice(0, limit).map((finding, idx) => ({
    ...finding,
    priorityRank: idx + 1
  }));
}

export function selectCrawlBudget(estimatedPages: number): { tier: "light" | "medium" | "heavy"; maxPages: number } {
  if (estimatedPages < 20) return { tier: "light", maxPages: 25 };
  if (estimatedPages <= 60) return { tier: "medium", maxPages: 60 };
  return { tier: "heavy", maxPages: 100 };
}
