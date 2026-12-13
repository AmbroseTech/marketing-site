import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { getLeaderboard, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CategoryLeaderboardPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = getStore();
  const category = store.categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const { verified, unverified } = getLeaderboard(category.slug);
  const featuredBoosts = store.boosts.filter((b) => {
    const s = store.sites.find((site) => site.id === b.siteId);
    return b.status === "ACTIVE" && s?.categorySlug === category.slug;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/leaderboards" className="text-xs font-bold text-slate-500 hover:text-slate-900">
            ← All Leaderboards
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
            {category.name} Rankings
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Verified sites always rank first. Paid boosts appear only in Featured slots and never change organic rank.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {store.categories.slice(0, 8).map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                c.slug === category.slug
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      {featuredBoosts.length > 0 && (
        <GlassCard className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              Featured in {category.name}
            </h2>
            <StatusPill label="Paid Boost · Does Not Affect Rank" tone="indigo" />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featuredBoosts.map((b) => {
              const site = store.sites.find((s) => s.id === b.siteId);
              if (!site) return null;
              return (
                <Link
                  key={b.id}
                  href={`/site/${site.slug}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">{site.domain}</span>
                    <StatusPill label={b.tier} tone="indigo" />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-slate-800">{site.title}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    Score {site.overallScore}/100 · {site.valuation.label}
                  </p>
                </Link>
              );
            })}
          </div>
        </GlassCard>
      )}

      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Verified Sites ({verified.length})
          </h2>
          <StatusPill label="Verified Ownership" tone="emerald" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-5 py-3">Rank</th>
                <th className="px-5 py-3">Site</th>
                <th className="px-5 py-3">Category Score</th>
                <th className="px-5 py-3">Percentile</th>
                <th className="px-5 py-3">30d Change</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {verified.map((row) => {
                const site = store.sites.find((s) => s.id === row.siteId);
                return (
                  <tr key={row.siteId} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-mono text-sm font-extrabold text-slate-900">
                      #{row.rank}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/site/${site?.slug ?? row.domain}`}
                        className="font-mono font-bold text-slate-900 hover:underline"
                      >
                        {row.domain}
                      </Link>
                      {site && <p className="text-xs font-medium text-slate-500">{site.title}</p>}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-extrabold text-slate-900">
                      {row.categoryScore}/100
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-700">
                      Top {Math.max(1, 100 - row.percentile)}%
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-emerald-700">
                      {row.rankDelta30d >= 0 ? `+${row.rankDelta30d}` : row.rankDelta30d}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/report/${site?.slug ?? row.domain}`}
                        className="text-xs font-bold text-slate-900 underline"
                      >
                        View Report
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {verified.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm font-medium text-slate-500">
                    No verified sites in {category.name} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {unverified.length > 0 && (
        <GlassCard className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-extrabold text-slate-900">
              Unverified Sites ({unverified.length})
            </h2>
            <StatusPill label="Estimated Only" tone="amber" />
          </div>
          <div className="divide-y divide-slate-200">
            {unverified.map((row) => {
              const site = store.sites.find((s) => s.id === row.siteId);
              return (
                <div key={row.siteId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <Link
                      href={`/report/${site?.slug ?? row.domain}`}
                      className="font-mono text-sm font-bold text-slate-900 hover:underline"
                    >
                      #{row.rank} · {row.domain}
                    </Link>
                    <p className="text-xs font-medium text-slate-500">
                      Score {row.categoryScore}/100 · Verify ownership to join Verified rankings
                    </p>
                  </div>
                  <StatusPill label="Unverified" tone="slate" />
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
