import { describe, expect, it } from "vitest";
import {
  analyzeSnapshot,
  checkUrlSsrf,
  computeOverallScore,
  detectTechStack,
  extractRegisteredDomain,
  isPrivateOrReservedIp,
  normalizeUrl,
  rankTopFixes,
  selectCrawlBudget
} from "./index.js";

describe("URL normalization", () => {
  it("normalizes bare domains and strips fragments/trailing slashes", () => {
    const result = normalizeUrl("  Sub.KampalaPay.co.ug/pricing/#hero ");
    expect(result.normalizedUrl).toBe("https://sub.kampalapay.co.ug/pricing");
    expect(result.registeredDomain).toBe("kampalapay.co.ug");
    expect(result.slug).toBe("kampalapay-co-ug");
    expect(result.port).toBe(443);
  });

  it("extracts standard 2-part registered domains", () => {
    expect(extractRegisteredDomain("app.proofbase.io")).toBe("proofbase.io");
    expect(extractRegisteredDomain("example.com")).toBe("example.com");
  });

  it("rejects empty, invalid, and credentialed URLs", () => {
    expect(() => normalizeUrl("")).toThrow();
    expect(() => normalizeUrl("ftp://example.com")).toThrow();
    expect(() => normalizeUrl("https://user:pass@example.com")).toThrow();
    expect(() => normalizeUrl("https://intranet")).toThrow();
  });
});

describe("SSRF guard", () => {
  it("identifies private, loopback, link-local, and cloud metadata IPs", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.1.1")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.10")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
    expect(isPrivateOrReservedIp("fc00::1")).toBe(true);
    expect(isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
    expect(isPrivateOrReservedIp("1.1.1.1")).toBe(false);
  });

  it("blocks localhost, private DNS answers, and custom ports for unverified sites", () => {
    expect(checkUrlSsrf(new URL("http://localhost/admin")).allowed).toBe(false);
    expect(checkUrlSsrf(new URL("http://169.254.169.254/latest/meta-data")).allowed).toBe(false);
    expect(checkUrlSsrf(new URL("https://example.com:8443")).allowed).toBe(false);
    expect(checkUrlSsrf(new URL("https://example.com:8443"), { verifiedOwner: true }).allowed).toBe(true);
    expect(
      checkUrlSsrf(new URL("https://rebind.example.com"), { resolvedIps: ["10.0.0.2"] }).allowed
    ).toBe(false);
    expect(
      checkUrlSsrf(new URL("https://public.example.com"), { resolvedIps: ["93.184.216.34"] }).allowed
    ).toBe(true);
  });
});

describe("Scoring, crawl budget, and passive snapshot analysis", () => {
  it("computes weighted overall scores and crawl budgets", () => {
    const score = computeOverallScore({
      performance: 90,
      seo: 80,
      accessibility: 85,
      uiUx: 95,
      security: 75,
      content: 88
    });
    expect(score).toBeGreaterThanOrEqual(80);
    expect(score).toBeLessThanOrEqual(90);

    expect(selectCrawlBudget(10)).toEqual({ tier: "light", maxPages: 25 });
    expect(selectCrawlBudget(40)).toEqual({ tier: "medium", maxPages: 60 });
    expect(selectCrawlBudget(120)).toEqual({ tier: "heavy", maxPages: 100 });
  });

  it("analyzes a fast, well-hardened fixture site with high score", () => {
    const html = `<!doctype html>
      <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>KampalaPay Fast Checkout</title>
        <meta name="description" content="Fast mobile money checkout for East Africa." />
      </head>
      <body class="flex bg-slate-950">
        <h1>KampalaPay Checkout</h1>
        <img src="/hero.webp" alt="Checkout preview" />
        <p>${"Fast reliable payments for merchants across Africa. ".repeat(35)}</p>
        <script src="/_next/static/app.js"></script>
      </body>
      </html>`;

    const report = analyzeSnapshot("https://kampalapay.ug", {
      url: "https://kampalapay.ug",
      statusCode: 200,
      headers: {
        "strict-transport-security": "max-age=31536000",
        "content-security-policy": "default-src 'self'",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        server: "cloudflare"
      },
      html,
      loadTimeMs: 320,
      byteLength: Buffer.byteLength(html, "utf8")
    });

    expect(report.overallScore).toBeGreaterThanOrEqual(90);
    expect(report.techStack).toContain("Next.js");
    expect(report.techStack).toContain("Cloudflare");
    expect(report.findings.length).toBe(0);
  });

  it("flags insecure, slow, and broken fixture sites and ranks top fixes", () => {
    const html = `<html><body><img src="/a.png"><img src="/b.png"><p>Hello</p></body></html>`;
    const report = analyzeSnapshot("http://broken-fixture.example", {
      url: "http://broken-fixture.example",
      statusCode: 500,
      headers: {},
      html,
      loadTimeMs: 3400,
      byteLength: 620_000
    });

    expect(report.overallScore).toBeLessThan(55);
    expect(report.topFixes.length).toBeGreaterThan(5);
    expect(report.topFixes[0]?.priorityRank).toBe(1);
    expect(rankTopFixes(report.findings, 3)).toHaveLength(3);
    expect(detectTechStack(html, {})).toContain("Custom Web Stack");
  });
});
