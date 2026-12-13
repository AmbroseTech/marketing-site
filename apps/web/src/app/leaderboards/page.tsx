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
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Category Leaderboards</h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Verified sites are ranked first. Organic ranks are computed strictly from data — never from paid boosts.
        </p>
      </div>

      <GlassCard className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-950">Verified Sites ({verified.length})</h2>
          <StatusPill label="Verified First" tone="emerald" />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-y border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-3 py-2.5 font-bold">Rank</th>
                <th className="px-3 py-2.5 font-bold">Site</th>
                <th className="px-3 py-2.5 font-bold">Category</th>
                <th className="px-3 py-2.5 font-bold">Rank Score</th>
                <th className="px-3 py-2.5 font-bold">Percentile</th>
                <th className="px-3 py-2.5 font-bold">30d Move</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {verified.map((row) => {
                const site = store.sites.find((s) => s.id === row.siteId)!;
                return (
                  <tr key={row.siteId} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono font-extrabold text-slate-950">#{row.rank}</td>
                    <td className="px-3 py-2.5">
                      <Link href={`/report/${site.slug}`} className="font-mono font-bold text-slate-950 underline decoration-slate-300 hover:decoration-slate-950">
                        {site.domain}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{site.categoryName}</td>
                    <td className="px-3 py-2.5 font-mono font-extrabold text-slate-950">{row.categoryScore}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-emerald-700">Top {(100 - row.percentile + 1).toFixed(0)}%</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-slate-800">
                      {row.rankDelta30d >= 0 ? `+${row.rankDelta30d}` : row.rankDelta30d}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-950">Unverified Sites ({unverified.length})</h2>
          <StatusPill label="Estimated Only" tone="amber" />
        </div>
        <div className="mt-4 space-y-2 text-xs">
          {unverified.map((row) => {
            const site = store.sites.find((s) => s.id === row.siteId)!;
            return (
              <div key={row.siteId} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                <Link href={`/report/${site.slug}`} className="font-mono font-bold text-slate-900 hover:underline">
                  #{row.rank} · {site.domain}
                </Link>
                <span className="font-mono font-bold text-slate-700">Score {row.categoryScore}</span>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
