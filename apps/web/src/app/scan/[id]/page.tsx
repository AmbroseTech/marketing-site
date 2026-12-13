import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ScanProgressPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const store = getStore();
  const scan = store.scans.find((s) => s.id === id);
  if (!scan) notFound();

  const site = store.sites.find((s) => s.id === scan.siteId);
  if (!site) notFound();

  const stages = [
    { label: "DNS & SSRF Guard", detail: `Verified public IP & allowed port for ${site.domain}` },
    { label: "Live Passive Fetch", detail: `Fetched ${site.url} in ${scan.durationMs}ms` },
    { label: "Security, SEO & Accessibility", detail: `Audited headers, tags, and ${site.findings.length} findings` },
    { label: "Valuation & Category Rank", detail: `Classified as ${site.categoryName} · Score ${site.overallScore}/100` }
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <GlassCard className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <StatusPill label="SCAN COMPLETED" tone="emerald" />
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">
              {site.domain}
            </h1>
            <p className="font-mono text-xs font-semibold text-slate-500">
              Scan ID: {scan.id} · {scan.durationMs}ms
            </p>
          </div>
          <ScoreRing score={site.overallScore} />
        </div>

        <div className="space-y-3">
          {stages.map((st) => (
            <div
              key={st.label}
              className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-xs font-extrabold text-slate-950">{st.label}</p>
                <p className="text-xs font-medium text-slate-600">{st.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <Link
            href={`/report/${site.slug}`}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Open Full Audit Report
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={`/site/${site.slug}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Public Site Profile
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
