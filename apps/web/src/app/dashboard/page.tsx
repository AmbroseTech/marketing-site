import Link from "next/link";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { BoostSliderCard } from "@/components/BoostSliderCard";
import { EXCHANGE_RATES, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const store = getStore();
  const verifiedSites = store.sites.filter((s) => Boolean(s.verifiedAt)).slice(0, 4);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Founder Dashboard</h1>
          <p className="text-sm text-slate-400">
            Manage verified sites, tracking snippets, marketplace listings, and visibility boosts.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-xl border border-violet-400/40 bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
        >
          Open Admin Command Center →
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Your Verified Sites</h2>
          <div className="space-y-3">
            {verifiedSites.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs"
              >
                <div>
                  <Link href={`/report/${s.slug}`} className="font-mono text-sm font-semibold text-cyan-300 hover:underline">
                    {s.domain}
                  </Link>
                  <p className="text-slate-400">{s.categoryName} · Score {s.overallScore}/100</p>
                </div>
                <StatusPill label={s.hasSnippet ? "Snippet Verified" : "DNS Verified"} tone="emerald" />
              </div>
            ))}
          </div>
        </GlassCard>

        <BoostSliderCard tiers={store.boostTiers} ugxRate={EXCHANGE_RATES.UGX} />
      </div>
    </div>
  );
}
