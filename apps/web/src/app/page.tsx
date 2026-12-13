import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Shield, Sparkles, TrendingUp } from "lucide-react";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { Slideshow } from "@proofbase/ui/slideshow";
import { ScanBuddy } from "@proofbase/ui/illustrations";
import { ScanForm } from "@/components/ScanForm";
import { getLeaderboard, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const store = getStore();
  const topSites = getLeaderboard().verified.slice(0, 6);
  const featuredBoosts = store.boosts.filter((boost) => boost.status === "ACTIVE").slice(0, 3);

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-slate-950/60 px-5 py-12 text-center shadow-[0_0_80px_rgba(34,211,238,0.08)] sm:px-12 sm:py-14">
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="flex justify-center"><ScanBuddy expression="thinking" size={82} /></div>
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Free site report. No account needed.
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Understand your site.
            <span className="block bg-gradient-to-r from-cyan-300 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Find your next opportunity.
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
            Get a clear report on site quality, an estimated value range, and where the project could grow next.
          </p>
          <div className="pt-2">{process.env.NODE_ENV === "production" ? <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">Live scanning is not available in this deployment yet.</p> : <ScanForm />}</div>
          {process.env.NODE_ENV !== "production" && <p className="mx-auto max-w-xl text-xs leading-5 text-amber-200/80">Local preview reports use a sample page snapshot; live worker scans are not connected yet.</p>}
          <p className="mx-auto max-w-xl text-xs leading-5 text-slate-400">
            Reading a report is free. Verify ownership before listing a site, hiring, or buying a boost.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" /><strong className="font-mono text-white">{store.sites.length}</strong> sites indexed</span>
            <span className="inline-flex items-center gap-1.5"><Shield className="h-4 w-4 text-cyan-400" aria-hidden="true" /><strong className="font-mono text-white">{store.sites.filter((site) => site.verifiedAt).length}</strong> verified owners</span>
            <span className="inline-flex items-center gap-1.5"><TrendingUp className="h-4 w-4 text-violet-400" aria-hidden="true" /><strong className="font-mono text-white">{store.listings.filter((listing) => listing.status === "ACTIVE").length}</strong> active listings</span>
          </div>
        </div>
      </section>

      <Slideshow
        label="How Proofbase works"
        slides={[
          { title: "Paste a link", content: <GlassCard className="min-h-48 p-6 sm:p-8"><span className="font-mono text-xs text-cyan-300">01 / Start</span><h2 className="mt-3 text-xl font-bold text-white">Paste a website link</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Get started without creating an account. A public site can be scanned with passive checks.</p></GlassCard> },
          { title: "Watch the scan", content: <GlassCard className="min-h-48 p-6 sm:p-8"><span className="font-mono text-xs text-cyan-300">02 / Analyze</span><h2 className="mt-3 text-xl font-bold text-white">See what is being checked</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Follow performance, accessibility, content, and security checks as they complete.</p></GlassCard> },
          { title: "Read the report", content: <GlassCard className="min-h-48 p-6 sm:p-8"><span className="font-mono text-xs text-cyan-300">03 / Understand</span><h2 className="mt-3 text-xl font-bold text-white">Get practical next steps</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Review strengths, issues, and valuation ranges. Estimates stay clearly labelled until verified.</p></GlassCard> },
          { title: "Climb the category ranking", content: <GlassCard className="min-h-48 p-6 sm:p-8"><span className="font-mono text-xs text-cyan-300">04 / Improve</span><h2 className="mt-3 text-xl font-bold text-white">Build a stronger ranking</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Organic rankings use site data. Paid Featured placements never change score or rank.</p></GlassCard> },
          { title: "Sell or hire", content: <GlassCard className="min-h-48 p-6 sm:p-8"><span className="font-mono text-xs text-cyan-300">05 / Connect</span><h2 className="mt-3 text-xl font-bold text-white">Sell, partner, or hire</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Verify ownership to post a listing and meet interested buyers, co-founders, or employees.</p></GlassCard> }
        ]}
      />

      {featuredBoosts.length > 0 && <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><StatusPill label="Featured" tone="violet" /><span className="text-xs text-slate-400">Paid boosts never affect organic rank.</span></div><Link href="/dashboard" className="text-xs text-cyan-300 hover:underline">Manage a boost <ArrowUpRight className="inline h-3.5 w-3.5" aria-hidden="true" /></Link></div>
        <div className="grid gap-4 md:grid-cols-3">{featuredBoosts.map((boost) => {
          const site = store.sites.find((record) => record.id === boost.siteId);
          if (!site) return null;
          return <GlassCard key={boost.id} className="p-4"><div className="flex items-center justify-between gap-2"><StatusPill label={"Featured · " + boost.tier} tone="violet" /><span className="font-mono text-xs text-cyan-300">Score {site.overallScore}</span></div><Link href={"/report/" + site.slug} className="mt-2 block text-base font-semibold text-white hover:text-cyan-300">{site.title}</Link><p className="mt-1 font-mono text-xs text-slate-400">{site.domain}</p></GlassCard>;
        })}</div>
      </section>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-white">Top verified sites</h2><p className="mt-1 text-xs leading-5 text-slate-400">Organic ranks use site data. Paid boosts do not change scores or rank.</p></div><Link href="/leaderboards" className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:underline">View rankings <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link></div>
        {topSites.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{topSites.map((ranked) => {
          const site = store.sites.find((record) => record.id === ranked.siteId);
          if (!site) return null;
          return <GlassCard key={site.id} className="flex items-center justify-between gap-4 p-5"><div className="min-w-0 space-y-1.5"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-bold text-cyan-300">#{ranked.rank}</span><StatusPill label={site.categoryName} tone="cyan" /><StatusPill label="Verified" tone="emerald" /></div><Link href={"/report/" + site.slug} className="block truncate text-sm font-semibold text-white hover:text-cyan-300">{site.title}</Link><p className="font-mono text-xs text-slate-400">{"$"}{site.valuation.lowUsd.toLocaleString()} - {"$"}{site.valuation.highUsd.toLocaleString()} estimated</p></div><ScoreRing score={site.overallScore} size={68} /></GlassCard>;
        })}</div> : <GlassCard className="p-6 text-center"><p className="font-semibold text-white">No verified sites are ranked yet.</p><p className="mt-1 text-sm text-slate-400">Run a scan to get started. Verified sites appear here once they have a report.</p><Link href="/leaderboards" className="mt-4 inline-flex text-sm font-medium text-cyan-300 hover:underline">Browse all rankings</Link></GlassCard>}
      </section>

      <section className="rounded-3xl border border-violet-400/20 bg-violet-500/5 p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold text-white">Looking for people or a project?</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Browse opportunities posted by verified owners. Sale negotiations happen between users, with third-party escrow chosen by the buyer and seller.</p></div><div className="flex flex-wrap gap-2"><Link href="/boards/for-sale" className="rounded-xl border border-cyan-400/30 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">For sale</Link><Link href="/boards/cofounders" className="rounded-xl border border-cyan-400/30 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">Co-founders</Link><Link href="/boards/hiring" className="rounded-xl border border-cyan-400/30 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">Hiring</Link></div></div>
      </section>
    </div>
  );
}
