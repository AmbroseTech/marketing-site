import Link from "next/link";
import { notFound } from "next/navigation";
import {
  applyExpectedFix, buildSevenDayPlan, computeOverallScore, createSiteDna, getSiteArchetype, makeVerdict, rankTopFixes,
  assessBuyerReadiness, type ModuleScores
} from "@proofbase/scanner";
import { estimateValuation, type ValuationInput } from "@proofbase/valuation";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { ScanBuddy } from "@proofbase/ui/illustrations";
import { ReportPlan, type ReportTask } from "@/components/ReportPlan";
import { ScanReplayPlayer } from "@/components/ScanReplayPlayer";
import { estimateFixValueImpact } from "@/lib/report-analysis";
import { getScanReplayForSite } from "@/lib/scan-replay";
import { getLeaderboard, getStore } from "@/lib/store";

const moduleLabels: Record<keyof ModuleScores, string> = {
  performance: "Performance", seo: "SEO", accessibility: "Accessibility", uiUx: "UI & UX", security: "Security (passive)", content: "Content"
};

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : Math.round((sorted[middle - 1]! + sorted[middle]!) / 2);
}

function valuationFor(site: ReturnType<typeof getStore>["sites"][number], scores: ModuleScores, qualityScore: number, visits: number) {
  const input: ValuationInput = {
    categorySlug: site.categorySlug, qualityScore, seoScore: scores.seo, securityScore: scores.security,
    domainAgeMonths: 12, monthlyVisitsEstimate: visits, isOwnerVerified: Boolean(site.verifiedAt), hasSnippetData: site.hasSnippet
  };
  return estimateValuation(input);
}

function fmtUsd(value: number): string { return `$${Math.round(value).toLocaleString()}`; }

function Radar({ site, medianScores, bestScores }: { site: ModuleScores; medianScores: ModuleScores; bestScores: ModuleScores }) {
  const keys = Object.keys(moduleLabels) as Array<keyof ModuleScores>;
  const coords = (scores: ModuleScores) => keys.map((key, index) => {
    const angle = (Math.PI * 2 * index) / keys.length - Math.PI / 2;
    const radius = 24 + (scores[key] / 100) * 74;
    return `${110 + Math.cos(angle) * radius},${110 + Math.sin(angle) * radius}`;
  }).join(" ");
  return <svg viewBox="0 0 220 220" role="img" aria-label="Estimated score comparison: this site, category median, and best category site" className="mx-auto w-full max-w-xs">
    {[25, 50, 75, 100].map((value) => <circle key={value} cx="110" cy="110" r={24 + value * 0.74} fill="none" stroke="#334155" strokeDasharray="3 5" />)}
    {keys.map((key, index) => { const angle = (Math.PI * 2 * index) / keys.length - Math.PI / 2; return <g key={key}><line x1="110" y1="110" x2={110 + Math.cos(angle) * 100} y2={110 + Math.sin(angle) * 100} stroke="#334155"/><text x={110 + Math.cos(angle) * 108} y={110 + Math.sin(angle) * 108} fill="#94a3b8" fontSize="7" textAnchor="middle" dominantBaseline="middle">{moduleLabels[key]}</text></g>; })}
    <polygon points={coords(bestScores)} fill="rgba(217,70,239,.08)" stroke="#d946ef" strokeWidth="1.5" />
    <polygon points={coords(medianScores)} fill="rgba(139,92,246,.1)" stroke="#8b5cf6" strokeWidth="1.5" />
    <polygon points={coords(site)} fill="rgba(34,211,238,.15)" stroke="#22d3ee" strokeWidth="2" />
  </svg>;
}

export default async function ReportContent({ slug }: { slug: string }) {
  const store = getStore();
  const site = store.sites.find((entry) => entry.slug === slug);
  if (!site) notFound();
  const replayEvents = await getScanReplayForSite(site.slug);
  const firstImpressionShot = [...replayEvents].reverse().find((entry) => entry.event.type === "screenshot" && entry.event.viewport === 360 && entry.event.imageUrl)?.event;
  const verified = Boolean(site.verifiedAt && site.hasSnippet);
  const archetype = getSiteArchetype(site.moduleScores);
  const verdict = makeVerdict(site.moduleScores, archetype);
  const dna = createSiteDna(site.moduleScores, site.categorySlug, site.domain);
  const ranked = rankTopFixes(site.findings, 20);
  const findings = buildSevenDayPlan(ranked);
  const visits = Math.round((site.estUsers.monthlyVisitsLow + site.estUsers.monthlyVisitsHigh) / 2);
  const baseline = valuationFor(site, site.moduleScores, site.overallScore, visits);
  const tasks: ReportTask[] = findings.map((finding) => {
    const impact = estimateFixValueImpact(finding, {
      categorySlug: site.categorySlug, scores: site.moduleScores, overallScore: site.overallScore,
      domainAgeMonths: 12, monthlyVisitsEstimate: visits, isOwnerVerified: Boolean(site.verifiedAt), hasSnippetData: site.hasSnippet
    });
    return {
      id: finding.id, title: finding.title, day: finding.day,
      scoreGain: impact.scoreGain,
      valueLow: impact.valueLow, valueHigh: impact.valueHigh,
      impactScore: finding.impactScore,
      effort: finding.effort, proofUrl: typeof finding.evidence?.url === "string" ? finding.evidence.url : site.url
    };
  });
  const topFiveScores = ranked.slice(0, 5).reduce((scores, finding) => applyExpectedFix(scores, finding).moduleScores, site.moduleScores);
  const topFiveValue = valuationFor(site, topFiveScores, computeOverallScore(topFiveScores), visits);
  const topFiveLow = Math.max(0, topFiveValue.lowUsd - baseline.lowUsd);
  const topFiveHigh = Math.max(topFiveLow, topFiveValue.highUsd - baseline.highUsd);
  const peers = store.sites.filter((entry) => entry.categorySlug === site.categorySlug);
  const peerMedian: ModuleScores = {
    performance: median(peers.map((entry) => entry.moduleScores.performance)),
    seo: median(peers.map((entry) => entry.moduleScores.seo)),
    accessibility: median(peers.map((entry) => entry.moduleScores.accessibility)),
    uiUx: median(peers.map((entry) => entry.moduleScores.uiUx)),
    security: median(peers.map((entry) => entry.moduleScores.security)),
    content: median(peers.map((entry) => entry.moduleScores.content))
  };
  const bestPeer = [...peers].sort((a, b) => b.overallScore - a.overallScore)[0];
  const worstGap = (Object.keys(moduleLabels) as Array<keyof ModuleScores>).map((key) => ({ key, delta: peerMedian[key] - site.moduleScores[key] })).sort((a, b) => b.delta - a.delta)[0];
  const bestGap = (Object.keys(moduleLabels) as Array<keyof ModuleScores>).map((key) => ({ key, delta: site.moduleScores[key] - peerMedian[key] })).sort((a, b) => b.delta - a.delta)[0];
  const leaderboard = getLeaderboard(site.categorySlug);
  const rankGroup = site.verifiedAt ? leaderboard.verified : leaderboard.unverified;
  const categoryRank = rankGroup.find((entry) => entry.siteId === site.id);
  const buyer = assessBuyerReadiness({
    scores: site.moduleScores, verified: Boolean(site.verifiedAt),
    hasAnalytics: site.techStack.some((tech) => /analytics/i.test(tech)),
    hasPrivacyPage: null, hasContactPage: null, wordCount: null, techStack: site.techStack
  });
  const firstImpressionChecks = ["Purpose clear within five seconds", "One clear call to action", "Trust signals visible", "Text readable at mobile size"];
  const scanHistory = store.scans.filter((scan) => scan.siteId === site.id);
  const orderedScans = [...scanHistory].filter((scan) => scan.overallScore !== null).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const scanScoreDelta = orderedScans.length > 1 ? (orderedScans.at(-1)!.overallScore ?? 0) - (orderedScans.at(-2)!.overallScore ?? 0) : null;

  return <div className="space-y-6 sm:space-y-8">
    <GlassCard className="overflow-hidden p-5 sm:p-7">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-center">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2"><StatusPill label={site.categoryName} tone="cyan"/><StatusPill label={site.isDemo ? "Demo" : verified ? "Verified" : "Estimated"} tone={site.isDemo ? "neutral" : verified ? "emerald" : "amber"}/>{categoryRank && <StatusPill label={`Estimated ${site.verifiedAt ? "verified" : "unverified"} category rank #${categoryRank.rank}`} tone="violet"/>}</div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">Plain-language verdict</p>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{verdict}</h1>
          <p className="max-w-3xl text-sm leading-6 text-slate-300">{site.title} · {site.url}</p>
          <p className="text-xs text-slate-500">Rule-based summary from the six measured areas. No local model output was used.</p>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-500/5 p-3">
            <ScanBuddy expression={archetype.expression} size={80}/><div><p className="text-xs uppercase tracking-wider text-cyan-200">Site archetype</p><h2 className="text-lg font-bold text-white">{archetype.name}</h2><p className="mt-1 text-xs leading-5 text-slate-300">{archetype.description}</p><div className="mt-2 flex flex-wrap gap-1.5">{archetype.traits.map((trait) => <span key={trait} className="rounded-full border border-slate-700 px-2 py-1 text-[10px] text-slate-300">{trait}</span>)}</div></div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2"><p className="text-xs text-slate-400">Estimated site quality score</p><ScoreRing score={site.overallScore} size={116}/><p className="text-xs text-slate-500">Based on passive scan signals</p></div>
      </div>
    </GlassCard>

    <section className="grid gap-4 md:grid-cols-3" aria-label="Site DNA and estimated value metrics">
      <GlassCard className="flex flex-col items-center justify-center p-4"><h2 className="self-start text-sm font-semibold text-white">Site DNA</h2><svg viewBox="0 0 120 120" role="img" aria-label={`Deterministic site fingerprint for ${site.categoryName}`} className="my-2 w-40 max-w-full"><defs><linearGradient id={`dna-${dna.seed}`} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#22d3ee"/><stop offset="1" stopColor="#d946ef"/></linearGradient></defs><circle cx="60" cy="60" r="56" fill="#020617" stroke="#334155"/><polygon points={dna.points.map((point) => `${point.x},${point.y}`).join(" ")} fill={`url(#dna-${dna.seed})`} fillOpacity=".2" stroke={`url(#dna-${dna.seed})`} strokeWidth="2"/>{dna.points.map((point, i) => <circle key={i} cx={point.x} cy={point.y} r="2" fill="#e0f2fe"/>)}<circle cx="60" cy="60" r="5" fill="#22d3ee"/></svg><p className="text-center text-[11px] text-slate-500">Generated deterministically from module scores and category.</p></GlassCard>
      <GlassCard className="p-5"><div className="flex items-center justify-between text-xs text-slate-400"><h2 className="font-semibold text-white">Estimated worth</h2><StatusPill label={site.isDemo ? "Demo" : site.valuation.label} tone={site.valuation.label === "Verified" && !site.isDemo ? "emerald" : "amber"}/></div><p className="mt-3 font-mono text-2xl font-bold text-white">{fmtUsd(site.valuation.lowUsd)}–{fmtUsd(site.valuation.highUsd)}</p><p className="mt-1 text-xs text-slate-400">Estimated range · confidence {site.valuation.confidence}</p><p className="mt-2 text-[11px] leading-5 text-slate-500">{site.valuation.disclaimer}</p><Link href="/methodology" className="mt-2 inline-block text-xs text-cyan-300 hover:underline">How this is calculated</Link></GlassCard>
      <GlassCard className="space-y-4 p-5">{[{ label: "Monthly active users", low: site.estUsers.monthlyActiveLow, high: site.estUsers.monthlyActiveHigh }, { label: "Monthly visits", low: site.estUsers.monthlyVisitsLow, high: site.estUsers.monthlyVisitsHigh }].map((item) => <div key={item.label}><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold text-white">{item.label}</h2><StatusPill label={site.isDemo ? "Demo" : verified ? "Verified" : "Estimated"} tone={verified && !site.isDemo ? "emerald" : "amber"}/></div><p className="mt-1 font-mono text-xl text-slate-100">{item.low.toLocaleString()}–{item.high.toLocaleString()}</p><p className="text-[11px] text-slate-500">{site.estUsers.confidence} confidence range</p></div>)}</GlassCard>
    </section>

    <GlassCard className="p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold text-white">Fix-to-value estimates</h2><p className="mt-1 text-xs text-slate-400">Rules apply each finding's expected score gain, then re-run the published valuation formula.</p></div><StatusPill label="Estimated · not guaranteed" tone="amber"/></div><div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-4"><p className="text-sm font-semibold text-white">Fix the top 5 and your estimated worth could rise by about {fmtUsd(topFiveLow)}–{fmtUsd(topFiveHigh)}.</p><p className="mt-1 text-xs text-slate-400">This is a directional scenario using the current estimated traffic midpoint. Improvements do not guarantee a sale price or actual value change.</p></div><div className="mt-4 grid gap-3 md:grid-cols-2">{findings.map((finding) => { const task = tasks.find((item) => item.id === finding.id); return <div key={finding.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-medium text-white">{finding.title}</h3><StatusPill label={finding.severity.toUpperCase()} tone={finding.severity === "critical" || finding.severity === "high" ? "rose" : "amber"}/></div><p className="mt-2 text-xs leading-5 text-slate-400">{finding.explanation}</p><p className="mt-2 text-xs text-cyan-200">Estimated +{task?.scoreGain ?? 0} score points · about {fmtUsd(task?.valueLow ?? 0)}–{fmtUsd(task?.valueHigh ?? 0)} estimated worth</p></div>; })}</div>{!findings.length && <p className="mt-4 text-sm text-slate-400">No scored findings were returned, so a fix-to-value scenario is unavailable.</p>}</GlassCard>

    <section className="grid gap-4 lg:grid-cols-2">
      <GlassCard className="p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-white">Buyer's-eye view</h2><StatusPill label="Estimated" tone="amber"/></div><p className="mt-1 text-xs text-slate-400">Buyer Readiness is a rule-based checklist, not a buyer decision or appraisal.</p><div className="mt-4 flex items-baseline gap-2"><span className="font-mono text-3xl font-bold text-cyan-200">{buyer.score}</span><span className="text-xs text-slate-400">Estimated Buyer Readiness score / 100</span></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><div><h3 className="text-xs font-semibold text-emerald-300">Green flags</h3><ul className="mt-2 space-y-2">{buyer.greenFlags.map((item) => <li key={item.label} className="text-xs"><span className="text-white">{item.label}</span><span className="block text-slate-500">{item.evidence}</span></li>)}</ul></div><div><h3 className="text-xs font-semibold text-rose-300">Red flags and missing signals</h3><ul className="mt-2 space-y-2">{buyer.missingItems.map((item) => <li key={item.label} className="text-xs"><span className="text-white">{item.label}</span><span className="block text-slate-500">{item.evidence}</span></li>)}</ul></div></div><h3 className="mt-4 text-xs font-semibold text-white">Three next confidence builders</h3><ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-300">{buyer.nextSteps.map((item) => <li key={item}>{item}</li>)}</ol><p className="mt-3 border-t border-slate-800 pt-3 text-[11px] text-slate-500">Privacy pages, contact routes, maintenance ownership, and analytics coverage were not fully crawled; unknowns stay marked unknown.</p></GlassCard>
      <GlassCard className="p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-white">First-impression test</h2><StatusPill label={firstImpressionShot?.type === "screenshot" && firstImpressionShot.firstImpression ? "Estimated" : "Not enough data"} tone={firstImpressionShot?.type === "screenshot" && firstImpressionShot.firstImpression ? "amber" : "neutral"}/></div><p className="mt-1 text-xs text-slate-400">Rule-based cues from the first mobile screen. They describe visible page structure, not a guarantee of user understanding.</p>{firstImpressionShot?.type === "screenshot" && firstImpressionShot.imageUrl ? <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(220px,.85fr)]"><div><div className="relative mx-auto max-h-[32rem] max-w-xs overflow-hidden rounded-xl border border-slate-700"><img src={firstImpressionShot.imageUrl} alt="First mobile viewport with numbered issue callouts" className="block h-auto w-full" loading="lazy"/><svg viewBox="0 0 360 800" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" role="img" aria-label={`${firstImpressionShot.highlights?.length ?? 0} numbered visual callouts`}>{firstImpressionShot.highlights?.map((item, index) => <g key={`${index}-${item.label}`}><rect x={item.x} y={item.y} width={item.width} height={item.height} fill="rgba(251,191,36,.14)" stroke="#fbbf24" strokeWidth="2"/><circle cx={Math.max(10, item.x + 9)} cy={Math.max(10, item.y + 9)} r="9" fill="#fbbf24"/><text x={Math.max(10, item.x + 9)} y={Math.max(10, item.y + 12)} textAnchor="middle" fill="#111827" fontSize="9" fontWeight="700">{index + 1}</text><title>{item.label}</title></g>)}</svg></div></div><div>{firstImpressionShot.firstImpression && <><p className="font-mono text-2xl font-bold text-cyan-200">Estimated {firstImpressionShot.firstImpression.score}/100</p><p className="text-[11px] text-slate-500">Four automated cues; no model wording was used.</p><ul className="mt-3 space-y-2">{[{ label: firstImpressionChecks[0], passed: firstImpressionShot.firstImpression.purposeClear }, { label: firstImpressionChecks[1], passed: firstImpressionShot.firstImpression.singleClearCallToAction }, { label: firstImpressionChecks[2], passed: firstImpressionShot.firstImpression.trustSignalsVisible }, { label: firstImpressionChecks[3], passed: firstImpressionShot.firstImpression.textReadable }].map((item, index) => <li key={item.label} className="rounded-lg border border-slate-800 px-3 py-2 text-xs"><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-slate-200">{index + 1}</span><span className={item.passed ? "text-emerald-200" : "text-amber-200"}>{item.passed ? "Signal found" : "Not detected"}</span><span className="mt-1 block text-slate-400">{item.label}</span></li>)}</ul></> }</div></div> : <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-500/5 p-4"><StatusPill label="Not enough data" tone="amber"/><p className="mt-2 text-sm text-slate-200">No saved 360px browser capture is available for this report. Run a browser-enabled scan to assess the first screen.</p></div>}<p className="mt-3 text-[11px] text-slate-500">How measured: the scan checks a visible heading, one prominent action, trust-related words, and sampled text size and contrast. Local vision analysis is not configured.</p></GlassCard>
    </section>

    <section className="grid gap-4 lg:grid-cols-2">
      <GlassCard className="p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold text-white">Estimated score breakdown</h2><p className="mt-1 text-xs text-slate-400">All six scores come from passive rules in this scan.</p></div><StatusPill label="Estimated" tone="amber"/></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{(Object.keys(moduleLabels) as Array<keyof ModuleScores>).map((key) => <div key={key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-200">{moduleLabels[key]}</span><span className="font-mono text-xs text-cyan-200">Estimated {site.moduleScores[key]}/100</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500" style={{ width: `${site.moduleScores[key]}%` }}/></div><p className="mt-2 text-[10px] text-slate-500">Category median: {peerMedian[key]} estimated · best site: {bestPeer ? `${bestPeer.moduleScores[key]} estimated` : "not enough data"}</p></div>)}</div></GlassCard>
      <GlassCard className="p-5 sm:p-6"><h2 className="text-lg font-semibold text-white">Peer radar</h2><p className="mt-1 text-xs text-slate-400">Estimated module scores compared with {peers.length} sites currently in {site.categoryName}.</p>{peers.length ? <><div className="mt-2"><Radar site={site.moduleScores} medianScores={peerMedian} bestScores={bestPeer?.moduleScores ?? peerMedian}/></div><div className="flex flex-wrap justify-center gap-4 text-[11px]"><span className="text-cyan-300">● This site (Estimated)</span><span className="text-violet-300">● Category median (Estimated)</span><span className="text-fuchsia-300">● Best site (Estimated)</span></div><p className="mt-3 text-center text-xs text-slate-300">Furthest behind: {worstGap && worstGap.delta > 0 ? moduleLabels[worstGap.key] : "none in the current comparison"} · Leads in: {bestGap && bestGap.delta > 0 ? moduleLabels[bestGap.key] : "no measured area"}</p></> : <p className="mt-4 text-sm text-slate-400">Not enough category data to draw a comparison.</p>}<p className="mt-2 text-center text-[10px] text-slate-500">How measured: current category report snapshots, including this site.</p></GlassCard>
    </section>

    <section className="grid gap-4 lg:grid-cols-2">
      <GlassCard className="p-5"><h2 className="text-lg font-semibold text-white">What is good</h2><ul className="mt-3 space-y-2 text-sm text-slate-300">{site.strengths.map((item) => <li key={item} className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2">{item}</li>)}</ul><h3 className="mt-5 text-sm font-semibold text-white">Detected tech stack</h3><div className="mt-2 flex flex-wrap gap-2">{site.techStack.map((tech) => <StatusPill key={tech} label={tech} tone="neutral"/>)}</div><p className="mt-3 text-[11px] text-slate-500">How measured: response headers and the scanned page markup. Detection can be incomplete.</p></GlassCard>
      <GlassCard className="p-5"><h2 className="text-lg font-semibold text-white">Keep, fix, kill</h2><p className="mt-1 text-xs text-slate-500">Each item links to the inspected URL or the finding evidence.</p><div className="mt-4 space-y-4"><div><h3 className="text-xs font-semibold text-emerald-300">Keep</h3><ul className="mt-2 space-y-1">{site.strengths.slice(0, 3).map((item) => <li key={item}><a href={site.url} target="_blank" rel="noreferrer" className="text-xs text-slate-300 underline decoration-slate-600 underline-offset-2">{item} · page evidence</a></li>)}</ul></div><div><h3 className="text-xs font-semibold text-amber-300">Fix first</h3><ul className="mt-2 space-y-1">{ranked.slice(0, 3).map((item) => <li key={item.id}><a href={typeof item.evidence?.url === "string" ? item.evidence.url : site.url} target="_blank" rel="noreferrer" className="text-xs text-slate-300 underline decoration-slate-600 underline-offset-2">{item.title}</a></li>)}</ul>{!ranked.length && <p className="mt-1 text-xs text-slate-500">No high-priority findings.</p>}</div><div><h3 className="text-xs font-semibold text-rose-300">Kill or remove</h3><p className="mt-2 text-xs text-slate-500">Not enough data: unused libraries, dead pages, and heavy scripts were not inventoried.</p></div></div></GlassCard>
    </section>

    <section className="grid gap-4 lg:grid-cols-2">
      <GlassCard className="p-5"><h2 className="text-lg font-semibold text-white">Problems found</h2>{ranked.length ? <div className="mt-3 space-y-3">{ranked.map((finding) => <article key={finding.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold text-white">{finding.title}</h3><StatusPill label={finding.severity.toUpperCase()} tone={finding.severity === "critical" || finding.severity === "high" ? "rose" : "amber"}/></div><p className="mt-1 text-slate-400">{finding.explanation}</p><p className="mt-1 text-slate-500">Why it matters: {finding.whyItMatters}</p><p className="mt-1.5 text-cyan-300">Fix: {finding.fix}</p><a href={typeof finding.evidence?.url === "string" ? finding.evidence.url : site.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-cyan-200 underline">Open evidence URL</a><p className="mt-1 text-[10px] text-slate-500">Evidence detail: {finding.evidence ? Object.entries(finding.evidence).map(([key, value]) => `${key}: ${String(value)}`).join(" · ") : "URL only; selector and screenshot evidence were not captured."}</p></article>)}</div> : <p className="mt-3 text-sm text-slate-400">No actionable findings were returned.</p>}<p className="mt-3 text-[11px] text-slate-500">How measured: passive headers and static markup checks; active testing was not performed.</p></GlassCard>
      <div className="space-y-4"><GlassCard className="p-5"><ScanReplayPlayer events={replayEvents}/>{scanScoreDelta === null ? <p className="mt-3 text-xs text-slate-400">Not enough data to compare this score with a previous scan.</p> : <p className="mt-3 text-xs text-cyan-200">Estimated score change since the previous scan: {scanScoreDelta > 0 ? "+" : ""}{scanScoreDelta} points.</p>}</GlassCard><GlassCard className="p-5"><h2 className="text-lg font-semibold text-white">How this report was measured</h2><ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-400"><li>Score and archetype are deterministic rules over six module scores.</li><li>DNA uses the category and module scores as its stable seed.</li><li>Valuation uses the published configured formula and Estimated traffic range.</li><li>Model wording is disabled; all text shown is rule-based.</li><li>Demo sites remain labelled Demo and are not presented as Verified.</li></ul></GlassCard></div>
    </section>

    <GlassCard className="p-5 sm:p-6"><ReportPlan slug={site.slug} title={site.title} tasks={tasks}/></GlassCard>

    <GlassCard className="p-6 text-center"><h2 className="text-xl font-bold text-white">We can help you get buyers, users and employees for this project. Would you like to continue?</h2><p className="mt-2 text-sm text-slate-400">Sign in to claim this site, verify ownership, unlock Verified metrics, and list on the marketplace.</p><div className="mt-4 flex flex-wrap justify-center gap-3"><Link href="/login" className="rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-2.5 text-sm font-semibold text-slate-950">Continue &amp; Claim Site</Link><Link href="/dashboard" className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-5 py-2.5 text-sm font-semibold text-cyan-200">Open Dashboard</Link></div></GlassCard>
  </div>;
}
