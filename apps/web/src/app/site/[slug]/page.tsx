import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { getStore } from "@/lib/store";
import { SiteActionsClient } from "@/components/SiteActionsClient";

export const dynamic = "force-dynamic";

export default async function PublicSitePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = getStore();
  const site = store.sites.find((s) => s.slug === slug || s.domain === slug || s.id === slug);
  if (!site) notFound();

  const listings = store.listings.filter((l) => l.siteId === site.id && l.status === "ACTIVE");

  return (
    <div className="space-y-8">
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                label={site.verifiedAt ? "Verified Owner" : "Estimated / Unverified"}
                tone={site.verifiedAt ? "emerald" : "amber"}
              />
              <Link href={`/category/${site.categorySlug}`}>
                <StatusPill label={site.categoryName} tone="sky" />
              </Link>
              {site.hasSnippet && <StatusPill label="Verified Traffic Snippet" tone="indigo" />}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{site.title}</h1>
            <p className="font-mono text-sm font-bold text-slate-600">{site.domain}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {site.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <ScoreRing score={site.overallScore} />
            <div className="space-y-2">
              <Link
                href={`/report/${site.slug}`}
                className="block rounded-lg bg-slate-900 px-4 py-2 text-center text-xs font-bold text-white hover:bg-slate-800"
              >
                Full Audit Report
              </Link>
              <Link
                href={`/dashboard/sites/${site.id}`}
                className="block rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                Owner Controls
              </Link>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Estimated Worth
            </span>
            <StatusPill label={site.valuation.label} tone={site.verifiedAt ? "emerald" : "amber"} />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            ${site.valuation.lowUsd.toLocaleString()} – ${site.valuation.highUsd.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Midpoint ${site.valuation.midUsd.toLocaleString()} · Confidence: {site.valuation.confidence}
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Monthly Active Users
            </span>
            <StatusPill label={site.estUsers.label} tone={site.hasSnippet ? "emerald" : "amber"} />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
            {site.estUsers.monthlyActiveLow.toLocaleString()} – {site.estUsers.monthlyActiveHigh.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Never shown as a bare number ·{" "}
            <Link href="/methodology" className="underline">
              How this is calculated
            </Link>
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Embeddable Rank Badge
          </span>
          <div className="mt-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/badge/${site.slug}`}
              alt={`Proofbase score badge for ${site.domain}`}
              className="h-11 w-auto"
            />
          </div>
          <p className="mt-2 truncate font-mono text-[11px] font-medium text-slate-500">
            /api/badge/{site.slug}
          </p>
        </GlassCard>
      </div>

      <SiteActionsClient
        siteId={site.id}
        domain={site.domain}
        listings={listings.map((l) => ({
          id: l.id,
          type: l.type,
          title: l.title,
          description: l.description,
          askingPriceUsd: l.askingPriceUsd,
          equityRange: l.equityRange,
          payRange: l.payRange,
          dealStage: l.dealStage
        }))}
      />
    </div>
  );
}
