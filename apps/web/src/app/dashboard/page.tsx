import Link from "next/link";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { BoostSliderCard } from "@/components/BoostSliderCard";
import { getSessionUser } from "@/lib/auth";
import { EXCHANGE_RATES, getStore } from "@/lib/store";
import { ScanBuddy } from "@proofbase/ui/illustrations";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const store = getStore();
  const user = await getSessionUser();
  const ownedSites = user ? store.sites.filter((site) => site.ownerId === user.id && !site.isDemo) : [];
  const verifiedSites = ownedSites.filter((site) => Boolean(site.verifiedAt));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Your workspace</p><h1 className="mt-2 text-3xl font-bold text-white">Founder dashboard</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">View sites linked to your account. Verify ownership to unlock listings and boosts.</p></div><Link href="/boards/for-sale" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-cyan-400/30 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">Browse marketplace</Link></div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-white">Your verified sites</h2><StatusPill label={verifiedSites.length + " linked"} tone={verifiedSites.length > 0 ? "emerald" : "neutral"} /></div>
          {verifiedSites.length > 0 ? <div className="mt-4 space-y-3">{verifiedSites.map((site) => <div key={site.id} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><Link href={"/report/" + site.slug} className="break-all font-mono text-sm font-semibold text-cyan-300 hover:underline">{site.domain}</Link><p className="mt-1 text-xs text-slate-400">{site.categoryName} · Score {site.overallScore}/100</p></div><StatusPill label={site.hasSnippet ? "Tracking installed" : "Owner verified"} tone="emerald" /></div>)}</div> : <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-5 sm:flex-row sm:items-center"><ScanBuddy expression="thinking" size={84} className="shrink-0" /><div><p className="font-medium text-white">{user ? "No verified site is linked to your account yet." : "Sign in to manage your sites."}</p><p className="mt-2 text-sm leading-6 text-slate-400">{user ? "Start with a free report, then complete ownership verification before listing or boosting a project." : "Scanning and reading reports is free. Sign in when you are ready to claim a site."}</p><Link href={user ? "/" : "/login"} className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300">{user ? "Run a free scan" : "Sign in"}</Link></div></div>}
        </GlassCard>

        {verifiedSites.length > 0 ? <BoostSliderCard tiers={store.boostTiers} ugxRate={EXCHANGE_RATES.UGX} /> : <GlassCard className="flex flex-col justify-center p-6"><StatusPill label="Boosts" tone="violet" /><h2 className="mt-4 text-lg font-semibold text-white">More visibility, after verification</h2><p className="mt-2 text-sm leading-6 text-slate-400">Boosts use clearly labelled Featured placements and never change organic ranking. They unlock after site ownership is verified.</p><Link href={user ? "/" : "/login"} className="mt-4 inline-flex w-fit items-center rounded-lg border border-cyan-400/30 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">{user ? "Start with a free scan" : "Sign in"}</Link></GlassCard>}
      </div>
    </div>
  );
}
