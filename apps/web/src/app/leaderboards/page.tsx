import Link from "next/link";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { getLeaderboard, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function LeaderboardsPage() {
  const store = getStore();
  const { verified, unverified } = getLeaderboard();

  return (
    <div className="space-y-8">
      <div><h1 className="text-3xl font-bold text-white">Category rankings</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Verified sites appear first. Ranks use site data; paid boosts do not change scores or placement.</p></div>

      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold text-white">Verified sites ({verified.length})</h2><StatusPill label="Verified first" tone="emerald" /></div>
        {verified.length > 0 ? <div className="mt-4 overflow-x-auto"><table aria-label="Verified site rankings" className="w-full min-w-[600px] text-left text-xs"><thead className="border-b border-slate-800 text-slate-400"><tr><th scope="col" className="py-2 pr-4">Rank</th><th scope="col" className="py-2 pr-4">Site</th><th scope="col" className="py-2 pr-4">Category</th><th scope="col" className="py-2 pr-4">Score</th><th scope="col" className="py-2 pr-4">Percentile</th><th scope="col" className="py-2">30-day move</th></tr></thead><tbody className="divide-y divide-slate-800/70">{verified.map((row) => {
          const site = store.sites.find((record) => record.id === row.siteId);
          if (!site) return null;
          return <tr key={row.siteId}><td className="py-3 pr-4 font-mono font-bold text-cyan-300">#{row.rank}</td><td className="py-3 pr-4"><Link href={"/report/" + site.slug} className="font-mono text-white hover:text-cyan-300">{site.domain}</Link></td><td className="py-3 pr-4 text-slate-300">{site.categoryName}</td><td className="py-3 pr-4 font-mono font-semibold text-white">{row.categoryScore}</td><td className="py-3 pr-4 font-mono text-emerald-300">Top {(100 - row.percentile + 1).toFixed(0)}%</td><td className="py-3 font-mono text-cyan-300">{row.rankDelta30d >= 0 ? "+" + row.rankDelta30d : row.rankDelta30d}</td></tr>;
        })}</tbody></table></div> : <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-400">Verified rankings will appear here when site reports are available.</p>}
      </GlassCard>

      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold text-white">Unverified sites ({unverified.length})</h2><StatusPill label="Estimated only" tone="amber" /></div>
        {unverified.length > 0 ? <div className="mt-4 space-y-2 text-xs">{unverified.map((row) => {
          const site = store.sites.find((record) => record.id === row.siteId);
          if (!site) return null;
          return <div key={row.siteId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3"><Link href={"/report/" + site.slug} className="break-all font-mono text-slate-200 hover:text-cyan-300">#{row.rank} · {site.domain}</Link><span className="font-mono text-slate-400">Score {row.categoryScore}</span></div>;
        })}</div> : <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-400">No unverified reports yet. Scan a public site to start a report.</p>}
      </GlassCard>
    </div>
  );
}