export interface RankingWeights {
  quality: number;
  verifiedUsersGrowth: number;
  uptimeReliability: number;
  contentFreshnessDepth: number;
  trustSignals: number;
}

export const DEFAULT_RANKING_WEIGHTS: RankingWeights = {
  quality: 0.3,
  verifiedUsersGrowth: 0.25,
  uptimeReliability: 0.15,
  contentFreshnessDepth: 0.15,
  trustSignals: 0.15
};

export interface RankableSiteInput {
  siteId: string;
  domain: string;
  isVerified: boolean;
  qualityScore: number;
  verifiedUsersGrowthScore: number;
  uptimeReliabilityScore: number;
  contentFreshnessDepthScore: number;
  trustSignalsScore: number;
  previousRank?: number;
}

export interface RankedSiteResult {
  siteId: string;
  domain: string;
  isVerified: boolean;
  categoryScore: number;
  rank: number;
  percentile: number;
  rankDelta30d: number;
  suspiciousJump: boolean;
}

function clamp(v: number): number {
  return Math.max(0, Math.min(100, v));
}

export function computeCategoryScore(
  input: RankableSiteInput,
  weights: RankingWeights = DEFAULT_RANKING_WEIGHTS
): number {
  const verifiedComponent = input.isVerified ? clamp(input.verifiedUsersGrowthScore) : clamp(input.verifiedUsersGrowthScore) * 0.4;
  const total =
    clamp(input.qualityScore) * weights.quality +
    verifiedComponent * weights.verifiedUsersGrowth +
    clamp(input.uptimeReliabilityScore) * weights.uptimeReliability +
    clamp(input.contentFreshnessDepthScore) * weights.contentFreshnessDepth +
    clamp(input.trustSignalsScore) * weights.trustSignals;

  return Number(total.toFixed(2));
}

function rankGroup(sites: RankableSiteInput[], weights: RankingWeights): RankedSiteResult[] {
  const withScores = sites
    .map((site) => ({
      site,
      score: computeCategoryScore(site, weights)
    }))
    .sort((a, b) => b.score - a.score || a.site.domain.localeCompare(b.site.domain));

  const total = withScores.length;
  return withScores.map((item, idx) => {
    const rank = idx + 1;
    const percentile = total <= 1 ? 100 : Number((((total - idx) / total) * 100).toFixed(1));
    const rankDelta30d = typeof item.site.previousRank === "number" ? item.site.previousRank - rank : 0;
    const suspiciousJump = rankDelta30d >= 20;

    return {
      siteId: item.site.siteId,
      domain: item.site.domain,
      isVerified: item.site.isVerified,
      categoryScore: item.score,
      rank,
      percentile,
      rankDelta30d,
      suspiciousJump
    };
  });
}

export function rankCategorySites(
  sites: RankableSiteInput[],
  weights: RankingWeights = DEFAULT_RANKING_WEIGHTS
): { verified: RankedSiteResult[]; unverified: RankedSiteResult[] } {
  const verifiedInputs = sites.filter((s) => s.isVerified);
  const unverifiedInputs = sites.filter((s) => !s.isVerified);

  return {
    verified: rankGroup(verifiedInputs, weights),
    unverified: rankGroup(unverifiedInputs, weights)
  };
}
