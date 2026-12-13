import crypto from "node:crypto";
import dns from "node:dns/promises";
import { analyzeSnapshot, checkUrlSsrf, normalizeUrl } from "@proofbase/scanner";
import { estimateActiveUsers, estimateValuation } from "@proofbase/valuation";
import { KeywordTfIdfClassifier } from "@proofbase/ranking";
import {
  appendAuditLog,
  getStore,
  type ScanRecord,
  type SiteRecord
} from "@/lib/store";

const classifier = new KeywordTfIdfClassifier();
const MAX_HTML_BYTES = 512 * 1024;

export async function runLivePassiveScan(
  rawUrl: string,
  actorEmail = "anonymous@visitor"
): Promise<{ scan: ScanRecord; site: SiteRecord; liveFetched: boolean }> {
  const store = getStore();
  const normalized = normalizeUrl(rawUrl);
  const parsedUrl = new URL(normalized.normalizedUrl);

  // 1. Resolve DNS and enforce SSRF protection before any outbound request
  let resolvedIps: string[] = [];
  try {
    const records = await dns.lookup(parsedUrl.hostname, { all: true });
    resolvedIps = records.map((r) => r.address);
  } catch {
    throw new Error(`Could not resolve DNS for ${parsedUrl.hostname}. Check the domain name.`);
  }

  const ssrf = checkUrlSsrf(parsedUrl, { verifiedOwner: false, resolvedIps });
  if (!ssrf.allowed) {
    throw new Error(ssrf.reason ?? "Blocked by SSRF protection.");
  }

  // 2. Perform real passive HTTP GET as ProofbaseBot/1.0
  const startedAtMs = Date.now();
  let statusCode = 200;
  const headersObj: Record<string, string> = {};
  let html = "";
  let byteLength = 0;

  try {
    const response = await fetch(normalized.normalizedUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "ProofbaseBot/1.0 (+https://proofbase.app/bot)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8"
      }
    });

    // Validate final redirected URL against SSRF rules as well
    if (response.url) {
      const finalUrl = new URL(response.url);
      const redirectSsrf = checkUrlSsrf(finalUrl, { verifiedOwner: false });
      if (!redirectSsrf.allowed) {
        throw new Error(redirectSsrf.reason ?? "Redirect target blocked by SSRF protection.");
      }
    }

    statusCode = response.status;
    response.headers.forEach((value, key) => {
      headersObj[key.toLowerCase()] = value;
    });

    const rawText = await response.text();
    const buf = Buffer.from(rawText, "utf8");
    byteLength = buf.byteLength;
    html =
      byteLength > MAX_HTML_BYTES
        ? buf.subarray(0, MAX_HTML_BYTES).toString("utf8")
        : rawText;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unable to reach target website.";
    if (msg.includes("SSRF")) throw err;
    throw new Error(`Live passive fetch failed for ${normalized.registeredDomain}: ${msg}`);
  }

  const loadTimeMs = Math.max(50, Date.now() - startedAtMs);

  // 3. Analyze real fetched HTML & headers
  const report = analyzeSnapshot(normalized.normalizedUrl, {
    url: normalized.normalizedUrl,
    statusCode,
    headers: headersObj,
    html,
    loadTimeMs,
    byteLength
  });

  const predictions = classifier.classify({
    title: report.title,
    bodyText: html.replace(/<[^>]+>/g, " ").slice(0, 4000),
    techStack: report.techStack
  });
  const primary = predictions[0] ?? {
    categorySlug: "other",
    categoryName: "Other",
    confidence: 0.5
  };

  const monthlyVisitsEstimate = Math.max(1500, report.overallScore * 160);
  const valuation = estimateValuation({
    categorySlug: primary.categorySlug,
    qualityScore: report.overallScore,
    seoScore: report.moduleScores.seo,
    securityScore: report.moduleScores.security,
    domainAgeMonths: 12,
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });
  const estUsers = estimateActiveUsers({
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });

  let site = store.sites.find((s) => s.domain === normalized.registeredDomain);
  if (!site) {
    site = {
      id: `site-${crypto.randomBytes(4).toString("hex")}`,
      ownerId: null,
      url: normalized.normalizedUrl,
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
      valuation,
      estUsers,
      techStack: report.techStack,
      strengths: report.strengths,
      findings: report.findings,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    store.sites.unshift(site);
  } else {
    site.url = normalized.normalizedUrl;
    site.title = report.title;
    site.categorySlug = primary.categorySlug;
    site.categoryName = primary.categoryName;
    site.overallScore = report.overallScore;
    site.moduleScores = report.moduleScores;
    site.valuation = valuation;
    site.estUsers = estUsers;
    site.findings = report.findings;
    site.strengths = report.strengths;
    site.techStack = report.techStack;
    site.isDemo = false;
  }

  const scan: ScanRecord = {
    id: `scan-${crypto.randomBytes(4).toString("hex")}`,
    siteId: site.id,
    domain: site.domain,
    url: site.url,
    status: "COMPLETED",
    stage: "completed",
    progress: 100,
    overallScore: report.overallScore,
    crawlPages: report.crawlBudget.maxPages,
    durationMs: loadTimeMs,
    startedAt: new Date(startedAtMs).toISOString(),
    finishedAt: new Date().toISOString()
  };

  store.scans.unshift(scan);
  appendAuditLog(
    actorEmail,
    "scan.completed",
    site.domain,
    `Live passive scan completed (${statusCode}, ${loadTimeMs}ms, ${Math.round(byteLength / 1024)}KB) — score ${report.overallScore}/100.`
  );

  return { scan, site, liveFetched: true };
}
