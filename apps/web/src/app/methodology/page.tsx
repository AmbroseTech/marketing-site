import { GlassCard } from "@proofbase/ui";
import { VALUATION_DISCLAIMER } from "@proofbase/valuation";

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Scoring, Ranking &amp; Valuation Methodology</h1>
      <GlassCard className="p-6 space-y-3 text-sm font-medium text-slate-700">
        <h2 className="text-lg font-extrabold text-slate-950">Category Ranking Weights</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="font-bold text-slate-950">Quality</strong> (automated passive scan score): 30%</li>
          <li><strong className="font-bold text-slate-950">Verified users and growth</strong> (snippet data): 25%</li>
          <li><strong className="font-bold text-slate-950">Uptime and reliability</strong>: 15%</li>
          <li><strong className="font-bold text-slate-950">Content freshness and depth</strong>: 15%</li>
          <li><strong className="font-bold text-slate-950">Trust signals</strong> (verified ownership, HTTPS, age, moderation standing): 15%</li>
        </ul>
        <p className="text-xs font-bold text-slate-950">
          Money never changes organic rank. Paid boosts only appear in clearly labelled Featured slots.
        </p>
      </GlassCard>

      <GlassCard className="p-6 space-y-3 text-sm font-medium text-slate-700">
        <h2 className="text-lg font-extrabold text-slate-950">Honest Valuation Formulas</h2>
        <p>
          With verified profit or revenue, Proofbase applies a 2x–4x annual profit multiple (or 1x–3x revenue multiple) adjusted for domain age, quality score, growth, and security posture. Without financials, Proofbase estimates monthly visits from traffic signals, applies a category revenue-per-visit proxy, and multiplies by 24–36 months.
        </p>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
          {VALUATION_DISCLAIMER}
        </p>
      </GlassCard>
    </div>
  );
}
