import http from "node:http";
import dns from "node:dns/promises";
import { analyzeSnapshot, checkUrlSsrf, normalizeUrl, type PassiveScanReport } from "@proofbase/scanner";
import { estimateActiveUsers, estimateValuation } from "@proofbase/valuation";
import { KeywordTfIdfClassifier } from "@proofbase/ranking";

const PORT = Number(process.env.WORKER_PORT ?? 4001);
const USER_AGENT = `ProofbaseBot/1.0 (+${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/bot)`;
const classifier = new KeywordTfIdfClassifier();

export async function runLivePassiveScan(rawUrl: string): Promise<{
  report: PassiveScanReport;
  categories: ReturnType<KeywordTfIdfClassifier["classify"]>;
  valuation: ReturnType<typeof estimateValuation>;
  estUsers: ReturnType<typeof estimateActiveUsers>;
}> {
  const normalized = normalizeUrl(rawUrl);
  const parsed = new URL(normalized.normalizedUrl);

  let resolvedIps: string[] = [];
  try {
    const records = await dns.lookup(parsed.hostname, { all: true });
    resolvedIps = records.map((r) => r.address);
  } catch {
    resolvedIps = [];
  }

  const ssrf = checkUrlSsrf(parsed, { resolvedIps });
  if (!ssrf.allowed) {
    throw new Error(`SSRF guard rejected target: ${ssrf.reason}`);
  }

  const started = Date.now();
  const res = await fetch(normalized.normalizedUrl, {
    headers: { "User-Agent": USER_AGENT },
    redirect: "follow",
    signal: AbortSignal.timeout(15_000)
  });

  const html = await res.text();
  const loadTimeMs = Date.now() - started;
  const headers: Record<string, string> = {};
  res.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  const report = analyzeSnapshot(normalized.normalizedUrl, {
    url: normalized.normalizedUrl,
    statusCode: res.status,
    headers,
    html,
    loadTimeMs,
    byteLength: Buffer.byteLength(html, "utf8")
  });

  const categories = classifier.classify({
    title: report.title,
    bodyText: html.replace(/<[^>]+>/g, " ").slice(0, 4000),
    techStack: report.techStack
  });

  const primaryCategory = categories[0]?.categorySlug ?? "other";
  const monthlyVisitsEstimate = Math.max(1200, report.overallScore * 180);

  const valuation = estimateValuation({
    categorySlug: primaryCategory,
    qualityScore: report.overallScore,
    seoScore: report.moduleScores.seo,
    securityScore: report.moduleScores.security,
    domainAgeMonths: 14,
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });

  const estUsers = estimateActiveUsers({
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });

  return { report, categories, valuation, estUsers };
}

function startServer() {
  const server = http.createServer((req, res) => {
    if (req.url === "/healthz" || req.url === "/readyz") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: "proofbase-worker",
          timestamp: new Date().toISOString()
        })
      );
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  server.listen(PORT, () => {
    console.log(`[proofbase-worker] listening on :${PORT} (User-Agent: ${USER_AGENT})`);
  });
}

if (process.argv[1]?.endsWith("index.ts")) {
  startServer();
}
