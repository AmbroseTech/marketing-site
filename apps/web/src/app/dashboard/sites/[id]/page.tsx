import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { BoostSliderCard } from "@/components/BoostSliderCard";
import { SiteVerifyClient } from "@/components/SiteVerifyClient";
import { EXCHANGE_RATES, getStore, getVerificationToken } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function DashboardSiteDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const store = getStore();
  const site = store.sites.find((s) => s.id === id || s.slug === id);
  if (!site) notFound();

  const token = getVerificationToken(site.id);
  const snippetCode = `<script defer src="/api/snippet.js" data-site="${site.id}"></script>`;
  const badgeHtml = `<a href="/site/${site.slug}"><img src="/api/badge/${site.slug}" alt="Proofbase Score for ${site.domain}" /></a>`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/dashboard" className="text-xs font-bold text-slate-500 hover:text-slate-900">
            ← Founder Dashboard
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">{site.domain}</h1>
          <p className="text-sm font-medium text-slate-600">{site.title}</p>
        </div>
        <div className="flex items-center gap-4">
          <ScoreRing score={site.overallScore} />
          <div className="space-y-2">
            <Link
              href={`/report/${site.slug}`}
              className="block rounded-lg bg-slate-950 px-4 py-2 text-center text-xs font-bold text-white hover:bg-slate-800"
            >
              Public Report
            </Link>
            <Link
              href={`/site/${site.slug}`}
              className="block rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              Public Site Page
            </Link>
          </div>
        </div>
      </div>

      <SiteVerifyClient
        siteId={site.id}
        domain={site.domain}
        initialVerifiedAt={site.verifiedAt}
        token={token}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-950">Cookie-Free Tracking Snippet</h2>
            <StatusPill label="< 2 KB · Respects DNT" tone="emerald" />
          </div>
          <p className="text-xs font-medium text-slate-600">
            Install once to unlock <strong>Verified</strong> active user counts and uptime reliability
            on leaderboards. Sets zero cookies and respects browser Do Not Track.
          </p>
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs font-bold text-slate-900">
            {snippetCode}
          </pre>

          <div className="border-t border-slate-200 pt-4 space-y-2">
            <h3 className="text-sm font-extrabold text-slate-950">Embeddable SVG Rank Badge</h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/badge/${site.slug}`}
              alt={`Proofbase score badge for ${site.domain}`}
              className="h-11 w-auto"
            />
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] font-semibold text-slate-700">
              {badgeHtml}
            </pre>
          </div>
        </GlassCard>

        <BoostSliderCard
          tiers={store.boostTiers}
          ugxRate={EXCHANGE_RATES.UGX}
          siteId={site.id}
          siteDomain={site.domain}
          isVerified={Boolean(site.verifiedAt)}
        />
      </div>
    </div>
  );
}
