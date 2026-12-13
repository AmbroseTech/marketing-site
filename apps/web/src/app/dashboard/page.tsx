import Link from "next/link";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { BoostSliderCard } from "@/components/BoostSliderCard";
import { getSessionUser } from "@/lib/auth";
import { EXCHANGE_RATES, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const store = getStore();
  const user = await getSessionUser();
  const verifiedSites = store.sites.filter((s) => Boolean(s.verifiedAt)).slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Founder Dashboard</h1>
          <p className="text-sm font-medium text-slate-600">
            Manage your verified sites, tracking snippets, marketplace listings, inbox, and visibility boosts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/listings/new"
            className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            + New Listing
          </Link>
          <Link
            href="/dashboard/inbox"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50"
          >
            Inbox ({store.offers.length + store.applications.length})
          </Link>
          <Link
            href="/settings"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50"
          >
            Settings
          </Link>
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-200"
            >
              Admin →
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-950">Your Verified Sites</h2>
          <div className="space-y-3">
            {verifiedSites.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs"
              >
                <div>
                  <Link
                    href={`/report/${s.slug}`}
                    className="font-mono text-sm font-extrabold text-slate-950 hover:underline"
                  >
                    {s.domain}
                  </Link>
                  <p className="font-medium text-slate-600">
                    {s.categoryName} · Score {s.overallScore}/100
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill label={s.hasSnippet ? "Snippet Verified" : "DNS Verified"} tone="emerald" />
                  <Link
                    href={`/dashboard/sites/${s.id}`}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-100"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <BoostSliderCard
          tiers={store.boostTiers}
          ugxRate={EXCHANGE_RATES.UGX}
          siteId={verifiedSites[0]?.id}
          siteDomain={verifiedSites[0]?.domain}
          isVerified={Boolean(verifiedSites[0]?.verifiedAt)}
        />
      </div>
    </div>
  );
}
