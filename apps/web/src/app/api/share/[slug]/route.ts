import { NextResponse } from "next/server";
import { computeOverallScore, createSiteDna, getSiteArchetype, getToneCopy, makeVerdict, rankTopFixes, type ModuleScores, type ScanFinding } from "@proofbase/scanner";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

function xml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function applyGain(scores: ModuleScores, finding: ScanFinding): ModuleScores {
  const key: keyof ModuleScores = finding.module === "uiUx" || finding.module === "bugs" ? "uiUx" :
    finding.module === "performance" ? "performance" : finding.module === "seo" ? "seo" :
      finding.module === "accessibility" ? "accessibility" : finding.module === "security" ? "security" : "content";
  return { ...scores, [key]: Math.min(100, scores[key] + finding.expectedScoreGain) };
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = getStore();
  const site = store.sites.find((entry) => entry.slug === slug);
  if (!site) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  const query = new URL(request.url).searchParams;
  const variant = ["verdict", "dna", "worth", "glowup"].includes(query.get("variant") ?? "") ? query.get("variant")! : "verdict";
  const format = query.get("format") === "square" ? "square" : "wide";
  const tone = query.get("tone") === "gentle" || query.get("tone") === "roast" ? query.get("tone")! : "straight";
  const width = 1200;
  const height = format === "square" ? 1200 : 630;
  const archetype = getSiteArchetype(site.moduleScores);
  const valueLabel = site.isDemo ? "Demo" : site.valuation.label;
  const dna = createSiteDna(site.moduleScores, site.categorySlug, site.domain);
  const fixes = rankTopFixes(site.findings, 5);
  const improvedScores = fixes.reduce((scores, finding) => applyGain(scores, finding), site.moduleScores);
  const improved = computeOverallScore(improvedScores);
  const verdict = makeVerdict(site.moduleScores, archetype);
  const title = variant === "dna" ? "Site DNA" : variant === "worth" ? "Estimated worth" : variant === "glowup" ? "Score glow-up" : archetype.name;
  const line = variant === "dna" ? `${site.categoryName} · deterministic fingerprint` :
    variant === "worth" ? `${valueLabel}${valueLabel === "Demo" ? " sample" : ""} range ${site.valuation.lowUsd.toLocaleString()}–${site.valuation.highUsd.toLocaleString()} USD` :
      variant === "glowup" ? `Estimated +${Math.max(0, improved - site.overallScore)} score points after the top five fixes` : getToneCopy(tone as "straight" | "gentle" | "roast", site.title, verdict.toLowerCase());
  const subtitle = variant === "verdict" ? `${archetype.name} · ${verdict}` : line;
  const points = dna.points.map((point) => `${point.x},${point.y}`).join(" ");
  const card = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Proofbase ${xml(title)} report card for ${xml(site.domain)}">
  <defs><linearGradient id="bg" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#020617"/><stop offset=".55" stop-color="#11113b"/><stop offset="1" stop-color="#30104c"/></linearGradient><linearGradient id="accent" x1="0" x2="1"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#d946ef"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="18" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <rect width="1200" height="${height}" rx="48" fill="url(#bg)"/><circle cx="1020" cy="100" r="210" fill="#8b5cf6" opacity=".13"/><circle cx="145" cy="${height - 70}" r="230" fill="#06b6d4" opacity=".12"/>
  <path d="M0 ${height - 100} Q280 ${height - 210} 530 ${height - 95} T1200 ${height - 150}" fill="none" stroke="#22d3ee" opacity=".18" stroke-width="3"/>
  <text x="76" y="92" fill="#67e8f9" font-family="Arial,sans-serif" font-size="24" font-weight="700" letter-spacing="6">PROOFBASE · SITE REPORT</text>
  <text x="76" y="${format === "square" ? 250 : 235}" fill="#fff" font-family="Arial,sans-serif" font-size="${variant === "worth" ? 76 : 68}" font-weight="700">${xml(site.title.slice(0, 30))}</text>
  <text x="76" y="${format === "square" ? 320 : 300}" fill="#cbd5e1" font-family="Arial,sans-serif" font-size="30">${xml(site.domain)}</text>
  <text x="76" y="${format === "square" ? 450 : 405}" fill="#fff" font-family="Arial,sans-serif" font-size="38" font-weight="600">${xml(title)}</text>
  <foreignObject x="76" y="${format === "square" ? 480 : 435}" width="720" height="150"><div xmlns="http://www.w3.org/1999/xhtml" style="color:#cbd5e1;font:24px Arial,sans-serif;line-height:1.4">${xml(subtitle.slice(0, 135))}</div></foreignObject>
  <g transform="translate(900 ${format === "square" ? 400 : 280})"><circle cx="110" cy="110" r="92" fill="#020617" stroke="url(#accent)" stroke-width="4" filter="url(#glow)"/><text x="110" y="116" text-anchor="middle" fill="#fff" font-family="monospace" font-size="64" font-weight="700">${variant === "glowup" ? site.overallScore : site.overallScore}</text><text x="110" y="150" text-anchor="middle" fill="#a5f3fc" font-family="Arial,sans-serif" font-size="17">ESTIMATED SCORE / 100</text></g>
  <g transform="translate(${format === "square" ? 920 : 960} ${format === "square" ? 760 : 455}) scale(2.2)"><circle cx="60" cy="60" r="57" fill="#020617" stroke="#475569"/><polygon points="${points}" fill="url(#accent)" fill-opacity=".22" stroke="url(#accent)" stroke-width="2"/></g>
  <text x="76" y="${height - 56}" fill="#94a3b8" font-family="Arial,sans-serif" font-size="20">${xml(site.categoryName)} · ${site.isDemo ? "DEMO" : site.valuation.label.toUpperCase()} · ${xml(site.valuation.confidence)} confidence</text>
  </svg>`;
  return new NextResponse(card, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=60, stale-while-revalidate=300", "X-Content-Type-Options": "nosniff" } });
}
