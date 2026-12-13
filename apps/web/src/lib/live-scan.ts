import crypto from "node:crypto";
import { normalizeUrl, type PassiveScanReport } from "@proofbase/scanner";
import { KeywordTfIdfClassifier } from "@proofbase/ranking";
import type { ActiveUsersResult, ValuationResult } from "@proofbase/valuation";
import { appendAuditLog, getStore, type ScanRecord, type SiteRecord } from "./store";

export interface LiveScanResult {
  report: PassiveScanReport;
  categories: ReturnType<KeywordTfIdfClassifier["classify"]>;
  valuation: ValuationResult;
  estUsers: ActiveUsersResult;
  durationMs: number;
}

export function persistLiveScan(rawUrl: string, result: LiveScanResult, actorEmail: string): { scan: ScanRecord; site: SiteRecord } {
  const normalized = normalizeUrl(rawUrl);
  const report = result.report;
  const store = getStore();
  const primary = result.categories[0] ?? { categorySlug: "other", categoryName: "Other", confidence: 0.5 };
  let site = store.sites.find((entry) => entry.domain === normalized.registeredDomain);

  if (!site) {
    site = {
      id: `site-${crypto.randomUUID()}`,
      ownerId: null,
      url: report.site.normalizedUrl,
      domain: normalized.registeredDomain,
      slug: normalized.slug,
      title: report.title,
      categorySlug: primary.categorySlug,
      categoryName: primary.categoryName,
      status: "ACTIVE",
      verifiedAt: null,
      hasSnippet: false,
      overallScore: report.overallScore,
      moduleScores: report.moduleScores,
      valuation: result.valuation,
      estUsers: result.estUsers,
      techStack: report.techStack,
      strengths: report.strengths,
      findings: report.findings,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    store.sites.unshift(site);
  } else {
    Object.assign(site, {
      url: report.site.normalizedUrl,
      title: report.title,
      categorySlug: primary.categorySlug,
      categoryName: primary.categoryName,
      overallScore: report.overallScore,
      moduleScores: report.moduleScores,
      valuation: result.valuation,
      estUsers: result.estUsers,
      techStack: report.techStack,
      strengths: report.strengths,
      findings: report.findings,
      isDemo: false
    });
  }

  const finishedAt = new Date().toISOString();
  const scan: ScanRecord = {
    id: `scan-${crypto.randomUUID()}`,
    siteId: site.id,
    domain: site.domain,
    url: report.site.normalizedUrl,
    status: "COMPLETED",
    stage: "completed",
    progress: 100,
    overallScore: report.overallScore,
    crawlPages: 1,
    durationMs: result.durationMs,
    startedAt: new Date(Date.now() - result.durationMs).toISOString(),
    finishedAt
  };
  store.scans.unshift(scan);
  appendAuditLog(actorEmail, "scan.completed", site.domain, `Passive homepage scan completed with score ${report.overallScore}/100.`);
  return { scan, site };
}
