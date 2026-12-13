import {
  clampScore,
  computeOverallScore,
  rankTopFixes,
  selectCrawlBudget,
  type ModuleScores,
  type ScanFinding
} from "./scoring.js";
import { normalizeUrl, type NormalizedSiteUrl } from "./url.js";
import { checkUrlSsrf } from "./ssrf.js";

export interface PageSnapshot {
  url: string;
  statusCode: number;
  headers: Record<string, string>;
  html: string;
  loadTimeMs: number;
  byteLength: number;
}

export interface PassiveScanReport {
  site: NormalizedSiteUrl;
  title: string;
  overallScore: number;
  moduleScores: ModuleScores;
  findings: ScanFinding[];
  topFixes: Array<ScanFinding & { priorityRank: number }>;
  strengths: string[];
  techStack: string[];
  crawlBudget: { tier: "light" | "medium" | "heavy"; maxPages: number };
  wordCount: number;
  scannedAt: string;
}

export function detectTechStack(html: string, headers: Record<string, string>): string[] {
  const stack = new Set<string>();
  const lowerHtml = html.toLowerCase();
  const server = (headers["server"] ?? "").toLowerCase();
  const poweredBy = (headers["x-powered-by"] ?? "").toLowerCase();

  if (lowerHtml.includes("__next_data__") || lowerHtml.includes("/_next/")) stack.add("Next.js");
  if (lowerHtml.includes("react") || lowerHtml.includes("data-reactroot")) stack.add("React");
  if (lowerHtml.includes("wp-content") || lowerHtml.includes("wordpress")) stack.add("WordPress");
  if (lowerHtml.includes("shopify")) stack.add("Shopify");
  if (lowerHtml.includes("tailwind") || /class="[^"]*\b(flex|grid|bg-slate|text-sm)\b/.test(lowerHtml)) {
    stack.add("Tailwind CSS");
  }
  if (server.includes("cloudflare") || headers["cf-ray"]) stack.add("Cloudflare");
  if (server.includes("vercel") || headers["x-vercel-id"]) stack.add("Vercel");
  if (server.includes("nginx")) stack.add("Nginx");
  if (server.includes("caddy")) stack.add("Caddy");
  if (poweredBy.includes("express")) stack.add("Express");
  if (lowerHtml.includes("gtag(") || lowerHtml.includes("googletagmanager")) stack.add("Google Analytics");

  if (stack.size === 0) stack.add("Custom Web Stack");
  return [...stack];
}

export function analyzeSnapshot(rawUrl: string, snapshot: PageSnapshot): PassiveScanReport {
  const site = normalizeUrl(rawUrl);
  const ssrf = checkUrlSsrf(new URL(site.normalizedUrl));
  if (!ssrf.allowed) {
    throw new Error(`SSRF blocked: ${ssrf.reason}`);
  }

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(snapshot.headers)) {
    headers[k.toLowerCase()] = v;
  }

  const html = snapshot.html;
  const findings: ScanFinding[] = [];
  const strengths: string[] = [];

  // Security passive checks
  let securityScore = 100;
  if (site.protocol !== "https:") {
    securityScore -= 30;
    findings.push({
      id: "sec-https",
      module: "security",
      severity: "critical",
      title: "Site is not served over HTTPS",
      explanation: "Traffic between visitors and your server is unencrypted.",
      whyItMatters: "Browsers mark HTTP sites as Not Secure, hurting trust and SEO.",
      fix: "Enable automatic HTTPS with TLS 1.3 via Caddy, Cloudflare, or Let's Encrypt.",
      impactScore: 95,
      effort: "low",
      expectedScoreGain: 12
    });
  } else {
    strengths.push("Served over HTTPS with encrypted transport.");
  }

  const requiredHeaders: Array<{ key: string; label: string; penalty: number; fix: string }> = [
    {
      key: "strict-transport-security",
      label: "Missing Strict-Transport-Security (HSTS) header",
      penalty: 12,
      fix: "Add Strict-Transport-Security: max-age=31536000; includeSubDomains."
    },
    {
      key: "content-security-policy",
      label: "Missing Content-Security-Policy (CSP) header",
      penalty: 15,
      fix: "Define a strict Content-Security-Policy header to prevent XSS and injection."
    },
    {
      key: "x-content-type-options",
      label: "Missing X-Content-Type-Options header",
      penalty: 8,
      fix: "Set X-Content-Type-Options: nosniff on all responses."
    },
    {
      key: "x-frame-options",
      label: "Missing clickjacking protection (X-Frame-Options)",
      penalty: 8,
      fix: "Set X-Frame-Options: DENY or frame-ancestors in CSP."
    }
  ];

  for (const h of requiredHeaders) {
    if (!headers[h.key]) {
      securityScore -= h.penalty;
      findings.push({
        id: `sec-${h.key}`,
        module: "security",
        severity: h.penalty >= 15 ? "high" : "medium",
        title: h.label,
        explanation: `Response did not include the ${h.key} security header.`,
        whyItMatters: "Security headers harden browsers against XSS, clickjacking, and downgrade attacks.",
        fix: h.fix,
        impactScore: 65,
        effort: "low",
        expectedScoreGain: 4
      });
    }
  }

  // Performance checks
  let performanceScore = 100;
  if (snapshot.loadTimeMs > 2500) {
    performanceScore -= 28;
    findings.push({
      id: "perf-ttfb",
      module: "performance",
      severity: "high",
      title: `Slow page response (${snapshot.loadTimeMs} ms)`,
      explanation: "Initial document response exceeded the 2.5s mobile budget.",
      whyItMatters: "Slow pages lose mobile visitors on 3G/4G networks.",
      fix: "Enable edge caching, compress responses with Brotli/Gzip, and optimize server queries.",
      impactScore: 85,
      effort: "medium",
      expectedScoreGain: 9,
      evidence: { loadTimeMs: snapshot.loadTimeMs }
    });
  } else if (snapshot.loadTimeMs > 1200) {
    performanceScore -= 12;
  } else {
    strengths.push(`Fast initial response time (${snapshot.loadTimeMs} ms).`);
  }

  if (snapshot.byteLength > 500_000) {
    performanceScore -= 18;
    findings.push({
      id: "perf-payload",
      module: "performance",
      severity: "medium",
      title: "Heavy HTML payload",
      explanation: `HTML document is ${Math.round(snapshot.byteLength / 1024)} KB.`,
      whyItMatters: "Large documents delay First Contentful Paint on mid-range phones.",
      fix: "Trim inline scripts/styles and defer non-critical data.",
      impactScore: 60,
      effort: "medium",
      expectedScoreGain: 5
    });
  }

  // SEO checks
  let seoScore = 100;
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch?.[1]?.trim() || site.registeredDomain;
  if (!titleMatch) {
    seoScore -= 25;
    findings.push({
      id: "seo-title",
      module: "seo",
      severity: "high",
      title: "Missing <title> tag",
      explanation: "The page does not define a document title.",
      whyItMatters: "Search engines and social previews rely on <title> to describe your page.",
      fix: "Add a unique 40–60 character <title> tag in <head>.",
      impactScore: 80,
      effort: "low",
      expectedScoreGain: 7
    });
  } else {
    strengths.push("Clear HTML <title> tag present.");
  }

  const hasMetaDesc = /<meta[^>]+name=["']description["'][^>]*>/i.test(html);
  if (!hasMetaDesc) {
    seoScore -= 18;
    findings.push({
      id: "seo-desc",
      module: "seo",
      severity: "medium",
      title: "Missing meta description",
      explanation: "No meta description tag was found.",
      whyItMatters: "Meta descriptions improve click-through rates from search results.",
      fix: "Add <meta name=\"description\" content=\"...\" /> between 120 and 160 characters.",
      impactScore: 62,
      effort: "low",
      expectedScoreGain: 4
    });
  }

  const hasH1 = /<h1[\s>]/i.test(html);
  if (!hasH1) {
    seoScore -= 12;
    findings.push({
      id: "seo-h1",
      module: "seo",
      severity: "low",
      title: "Missing primary <h1> heading",
      explanation: "No <h1> element was detected on the page.",
      whyItMatters: "A single <h1> clarifies topic hierarchy for search crawlers and screen readers.",
      fix: "Add one descriptive <h1> heading near the top of the main content.",
      impactScore: 45,
      effort: "low",
      expectedScoreGain: 3
    });
  }

  // Accessibility & UI/UX checks
  let accessibilityScore = 96;
  let uiUxScore = 95;
  const hasViewport = /<meta[^>]+name=["']viewport["'][^>]*>/i.test(html);
  if (!hasViewport) {
    uiUxScore -= 25;
    findings.push({
      id: "ux-viewport",
      module: "uiUx",
      severity: "high",
      title: "Missing responsive viewport meta tag",
      explanation: "Mobile browsers will render a zoomed-out desktop layout.",
      whyItMatters: "Mobile-first visitors on 360px screens will struggle to read and tap controls.",
      fix: "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />.",
      impactScore: 82,
      effort: "low",
      expectedScoreGain: 7
    });
  } else {
    strengths.push("Responsive mobile viewport configured.");
  }

  const hasLang = /<html[^>]+lang=["'][a-z-]+["']/i.test(html);
  if (!hasLang) {
    accessibilityScore -= 14;
    findings.push({
      id: "a11y-lang",
      module: "accessibility",
      severity: "medium",
      title: "Missing lang attribute on <html>",
      explanation: "Screen readers cannot reliably choose pronunciation rules without lang.",
      whyItMatters: "WCAG 2.2 AA requires a programmatic page language.",
      fix: "Set <html lang=\"en\"> (or your primary language code).",
      impactScore: 55,
      effort: "low",
      expectedScoreGain: 4
    });
  }

  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  const imgsWithoutAlt = imgTags.filter((tag) => !/\balt\s*=/i.test(tag)).length;
  if (imgsWithoutAlt > 0) {
    accessibilityScore -= Math.min(25, imgsWithoutAlt * 6);
    findings.push({
      id: "a11y-img-alt",
      module: "accessibility",
      severity: "medium",
      title: `${imgsWithoutAlt} image(s) missing alt text`,
      explanation: "Images without alt attributes are invisible to screen readers.",
      whyItMatters: "Alt text improves both accessibility and image SEO.",
      fix: "Add meaningful alt attributes to informative images and alt=\"\" to decorative ones.",
      impactScore: 60,
      effort: "low",
      expectedScoreGain: 5,
      evidence: { count: imgsWithoutAlt }
    });
  }

  // Content & status checks
  const textOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = textOnly ? textOnly.split(" ").length : 0;
  let contentScore = wordCount >= 180 ? 92 : wordCount >= 60 ? 78 : 55;
  if (wordCount < 60) {
    findings.push({
      id: "content-thin",
      module: "content",
      severity: "medium",
      title: "Thin visible page copy",
      explanation: `Only ${wordCount} visible words detected on the landing page.`,
      whyItMatters: "Thin content makes it harder for visitors and search engines to understand your offering.",
      fix: "Add clear value-proposition copy, feature details, and FAQs.",
      impactScore: 58,
      effort: "medium",
      expectedScoreGain: 5
    });
  }

  if (snapshot.statusCode >= 400) {
    uiUxScore -= 40;
    contentScore -= 30;
    findings.push({
      id: "bug-http-error",
      module: "bugs",
      severity: "critical",
      title: `HTTP ${snapshot.statusCode} error response`,
      explanation: `The target URL returned HTTP status ${snapshot.statusCode}.`,
      whyItMatters: "Broken landing pages immediately bounce visitors and fail ranking checks.",
      fix: "Ensure the root URL returns HTTP 200 OK.",
      impactScore: 98,
      effort: "high",
      expectedScoreGain: 15
    });
  }

  const moduleScores: ModuleScores = {
    performance: clampScore(performanceScore),
    seo: clampScore(seoScore),
    accessibility: clampScore(accessibilityScore),
    uiUx: clampScore(uiUxScore),
    security: clampScore(securityScore),
    content: clampScore(contentScore)
  };

  const overallScore = computeOverallScore(moduleScores);
  const topFixes = rankTopFixes(findings, 20);
  const techStack = detectTechStack(html, headers);
  const linkCount = (html.match(/<a\s+href=/gi) ?? []).length;
  const crawlBudget = selectCrawlBudget(linkCount);

  return {
    site,
    title,
    overallScore,
    moduleScores,
    findings,
    topFixes,
    strengths: strengths.length > 0 ? strengths : ["Publicly reachable web endpoint."],
    techStack,
    crawlBudget,
    wordCount,
    scannedAt: new Date().toISOString()
  };
}
