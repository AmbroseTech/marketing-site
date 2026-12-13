import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Shield, TrendingUp } from "lucide-react";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { ScanForm } from "@/components/ScanForm";
import { getLeaderboard, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const store = getStore();
  const board = getLeaderboard();
  const topSites = board.verified.slice(0, 6);
  const featuredBoosts = store.boosts.filter((b) => b.status === "ACTIVE").slice(0, 3);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:px-12">
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700">
            Free automated passive scan · No signup required
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Scan any site. Prove its rank. Sell, hire, or find co-founders.
          </h1>
          <p className="mx-auto max-w-2xl text-sm font-medium text-slate-600 sm:text-base">
            Paste a website link for an instant performance, SEO, accessibility, UI/UX, and passive security report, an honest valuation range, and a verified category rank.
          </p>
          <div className="pt-2">
            <ScanForm />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <strong className="font-mono font-extrabold text-slate-950">{store.sites.length}</strong> sites indexed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-slate-900" />
              <strong className="font-mono font-extrabold text-slate-950">
                {store.sites.filter((s) => s.verifiedAt).length}
              </strong>{" "}
              verified owners
            </span>
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-slate-900" />
              <strong className="font-mono font-extrabold text-slate-950">{store.listings.length}</strong> active board listings
            </span>
          </div>
        </div>
      </section>

      {/* Featured Boost Strip */}
      {featuredBoosts.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StatusPill label="Featured" tone="violet" />
              <span className="text-xs font-semibold text-slate-600">
                Boosted visibility slots — paid boosts never affect organic rank.
              </span>
            </div>
            <Link href="/dashboard" className="text-xs font-bold text-slate-950 underline hover:text-slate-700">
              Boost your verified site →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {featuredBoosts.map((b) => {
              const site = store.sites.find((s) => s.id === b.siteId);
              if (!site) return null;
              return (
                <GlassCard key={b.id} className="p-5">
                  <div className="flex items-center justify-between">
                    <StatusPill label={`Featured · ${b.tier}`} tone="violet" />
                    <span className="font-mono text-xs font-bold text-slate-900">Score {site.overallScore}</span>
                  </div>
                  <Link
                    href={`/report/${site.slug}`}
                    className="mt-2.5 block text-base font-extrabold text-slate-950 hover:underline"
                  >
                    {site.title}
                  </Link>
                  <p className="mt-1 font-mono text-xs font-medium text-slate-500">{site.domain}</p>
                </GlassCard>
              );
            })}
          </div>
        </section>
      )}

      {/* Top Verified Sites */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">Top Verified Sites</h2>
            <p className="text-xs font-medium text-slate-600">
              Ranked strictly from quality, verified traffic, uptime, and trust signals.
            </p>
          </div>
          <Link href="/leaderboards" className="inline-flex items-center gap-1 text-xs font-bold text-slate-950 underline hover:text-slate-700">
            Full leaderboards <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topSites.map((ranked) => {
            const site = store.sites.find((s) => s.id === ranked.siteId);
            if (!site) return null;
            return (
              <GlassCard key={site.id} className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-extrabold text-slate-950">#{ranked.rank}</span>
                    <StatusPill label={site.categoryName} tone="cyan" />
                    <StatusPill label="Verified" tone="emerald" />
                  </div>
                  <Link
                    href={`/report/${site.slug}`}
                    className="block truncate text-sm font-extrabold text-slate-950 hover:underline"
                  >
                    {site.title}
                  </Link>
                  <p className="font-mono text-xs font-semibold text-slate-600">
                    ${site.valuation.lowUsd.toLocaleString()}–${site.valuation.highUsd.toLocaleString()} ({site.valuation.label})
                  </p>
                </div>
                <ScoreRing score={site.overallScore} size={68} />
              </GlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
