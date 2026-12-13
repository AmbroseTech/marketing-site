import Link from "next/link";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { getLeaderboard, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function LeaderboardsPage() {
  const store = getStore();
  const { verified, unverified } = getLeaderboard();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Category Leaderboards</h1>
        <p className="mt-1 text-sm text-slate-400">
          Verified sites are ranked first. Organic ranks are computed strictly from data — never from paid boosts.
        </p>
      </div>

      <GlassCard className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Verified Sites ({verified.length})</h2>
          <StatusPill label="Verified First" tone="emerald" />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2 pr-4">Rank</th>
                <th className="py-2 pr-4">Site</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Rank Score</th>
                <th className="py-2 pr-4">Percentile</th>
                <th className="py-2">30d Move</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {verified.map((row) => {
                const site = store.sites.find((s) => s.id === row.siteId)!;
                return (
                  <tr key={row.siteId}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-cyan-300">#{row.rank}</td>
                    <td className="py-2.5 pr-4">
                      <Link href={`/report/${site.slug}`} className="font-mono text-white hover:text-cyan-300">
                        {site.domain}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-300">{site.categoryName}</td>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-white">{row.categoryScore}</td>
                    <td className="py-2.5 pr-4 font-mono text-emerald-300">Top {(100 - row.percentile + 1).toFixed(0)}%</td>
                    <td className="py-2.5 font-mono text-cyan-300">
                      {row.rankDelta30d >= 0 ? `+${row.rankDelta30d}` : row.rankDelta30d}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Unverified Sites ({unverified.length})</h2>
          <StatusPill label="Estimated Only" tone="amber" />
        </div>
        <div className="mt-4 space-y-2 text-xs">
          {unverified.map((row) => {
            const site = store.sites.find((s) => s.id === row.siteId)!;
            return (
              <div key={row.siteId} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5">
                <Link href={`/report/${site.slug}`} className="font-mono text-slate-200 hover:text-cyan-300">
                  #{row.rank} · {site.domain}
                </Link>
                <span className="font-mono text-slate-400">Score {row.categoryScore}</span>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
