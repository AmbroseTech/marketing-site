import { GlassCard } from "@proofbase/ui";
import { VALUATION_DISCLAIMER } from "@proofbase/valuation";

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold text-white">Scoring, Ranking &amp; Valuation Methodology</h1>
      <GlassCard className="p-6 space-y-3 text-sm text-slate-300">
        <h2 className="text-lg font-semibold text-white">Category Ranking Weights</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Quality (automated passive scan score): 30%</li>
          <li>Verified users and growth (snippet data): 25%</li>
          <li>Uptime and reliability: 15%</li>
          <li>Content freshness and depth: 15%</li>
          <li>Trust signals (verified ownership, HTTPS, age, moderation standing): 15%</li>
        </ul>
        <p className="text-xs text-cyan-300">
          Money never changes organic rank. Paid boosts only appear in clearly labelled Featured slots.
        </p>
      </GlassCard>

      <GlassCard className="p-6 space-y-3 text-sm text-slate-300">
        <h2 className="text-lg font-semibold text-white">Honest Valuation Formulas</h2>
        <p>
          With verified profit or revenue, Proofbase applies a 2x–4x annual profit multiple (or 1x–3x revenue multiple) adjusted for domain age, quality score, growth, and security posture. Without financials, Proofbase estimates monthly visits from traffic signals, applies a category revenue-per-visit proxy, and multiplies by 24–36 months.
        </p>
        <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          {VALUATION_DISCLAIMER}
        </p>
      </GlassCard>
    </div>
  );
}
