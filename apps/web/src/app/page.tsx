import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Shield, Sparkles, TrendingUp } from "lucide-react";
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
    <div className="space-y-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-slate-950/60 px-6 py-14 text-center shadow-[0_0_80px_rgba(34,211,238,0.08)] sm:px-12">
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" />
            Free automated passive scan · No signup required
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Scan any site. Prove its rank.{" "}
            <span className="bg-gradient-to-r from-cyan-300 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Sell, hire, or find co-founders.
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-300 sm:text-base">
            Paste a link to get an instant performance, SEO, accessibility, UI/UX, and passive security report, an honest valuation range, and a verified category rank.
          </p>
          <div className="pt-2">
            <ScanForm />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <strong className="font-mono text-white">{store.sites.length}</strong> sites indexed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-cyan-400" />
              <strong className="font-mono text-white">
                {store.sites.filter((s) => s.verifiedAt).length}
              </strong>{" "}
              verified owners
            </span>
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-violet-400" />
              <strong className="font-mono text-white">{store.listings.length}</strong> active board listings
            </span>
          </div>
        </div>
      </section>

      {/* Featured Boost Strip */}
      {featuredBoosts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StatusPill label="Featured" tone="violet" />
              <span className="text-xs text-slate-400">
                Boosted visibility slots — paid boosts never affect organic rank.
              </span>
            </div>
            <Link href="/dashboard" className="text-xs text-cyan-300 hover:underline">
              Boost your verified site →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {featuredBoosts.map((b) => {
              const site = store.sites.find((s) => s.id === b.siteId);
              if (!site) return null;
              return (
                <GlassCard key={b.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <StatusPill label={`Featured · ${b.tier}`} tone="violet" />
                    <span className="font-mono text-xs text-cyan-300">Score {site.overallScore}</span>
                  </div>
                  <Link
                    href={`/report/${site.slug}`}
                    className="mt-2 block text-base font-semibold text-white hover:text-cyan-300"
                  >
                    {site.title}
                  </Link>
                  <p className="mt-1 font-mono text-xs text-slate-400">{site.domain}</p>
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
            <h2 className="text-xl font-bold text-white">Top Verified Sites</h2>
            <p className="text-xs text-slate-400">Ranked purely from quality, verified traffic, uptime, and trust signals.</p>
          </div>
          <Link href="/leaderboards" className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:underline">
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
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-300">#{ranked.rank}</span>
                    <StatusPill label={site.categoryName} tone="cyan" />
                    <StatusPill label="Verified" tone="emerald" />
                  </div>
                  <Link
                    href={`/report/${site.slug}`}
                    className="block truncate text-sm font-semibold text-white hover:text-cyan-300"
                  >
                    {site.title}
                  </Link>
                  <p className="font-mono text-xs text-slate-400">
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
