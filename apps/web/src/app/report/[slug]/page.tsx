import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassCard, ScoreRing, StatusPill } from "@proofbase/ui";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = getStore();
  const site = store.sites.find((s) => s.slug === slug);
  if (!site) notFound();

  const modules = [
    { label: "Performance", score: site.moduleScores.performance },
    { label: "SEO", score: site.moduleScores.seo },
    { label: "Accessibility", score: site.moduleScores.accessibility },
    { label: "UI & UX", score: site.moduleScores.uiUx },
    { label: "Security (Passive)", score: site.moduleScores.security },
    { label: "Content", score: site.moduleScores.content }
  ];

  return (
    <div className="space-y-8">
      <GlassCard className="p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label={site.categoryName} tone="cyan" />
              <StatusPill
                label={site.verifiedAt ? "Verified Owner" : "Unverified (Estimated)"}
                tone={site.verifiedAt ? "emerald" : "amber"}
              />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{site.title}</h1>
            <p className="font-mono text-sm font-semibold text-slate-600">{site.url}</p>
          </div>
          <ScoreRing score={site.overallScore} size={100} />
        </div>
      </GlassCard>

      {/* Value Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Estimated Worth</span>
            <StatusPill label={site.valuation.label} tone={site.valuation.label === "Verified" ? "emerald" : "amber"} />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-950">
            ${site.valuation.lowUsd.toLocaleString()} – ${site.valuation.highUsd.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            Midpoint ${site.valuation.midUsd.toLocaleString()} · Confidence: {site.valuation.confidence}
          </p>
          <p className="mt-2 text-[11px] font-medium text-slate-500">{site.valuation.disclaimer}</p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Monthly Active Users</span>
            <StatusPill label={site.estUsers.label} tone={site.estUsers.label === "Verified" ? "emerald" : "amber"} />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-950">
            {site.estUsers.monthlyActiveLow.toLocaleString()} – {site.estUsers.monthlyActiveHigh.toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">Confidence: {site.estUsers.confidence}</p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Monthly Visits</span>
            <StatusPill label={site.estUsers.label} tone={site.estUsers.label === "Verified" ? "emerald" : "amber"} />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-slate-950">
            {site.estUsers.monthlyVisitsLow.toLocaleString()} – {site.estUsers.monthlyVisitsHigh.toLocaleString()}
          </p>
          <Link href="/methodology" className="mt-2 inline-block text-xs font-bold text-slate-950 underline">
            How this is calculated →
          </Link>
        </GlassCard>
      </div>

      {/* Score Breakdown */}
      <GlassCard className="p-6">
        <h2 className="text-lg font-extrabold text-slate-950">Score Breakdown</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <div key={m.label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-slate-800">{m.label}</span>
                <span className="font-mono font-extrabold text-slate-950">{m.score}/100</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-slate-900"
                  style={{ width: `${m.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Strengths & Findings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-6">
          <h2 className="text-lg font-extrabold text-slate-950">What Is Good</h2>
          <ul className="mt-3 space-y-2 text-sm font-medium text-emerald-950">
            {site.strengths.map((item) => (
              <li key={item} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2">
                {item}
              </li>
            ))}
          </ul>
          <h3 className="mt-6 text-sm font-extrabold text-slate-950">Detected Tech Stack</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {site.techStack.map((t) => (
              <StatusPill key={t} label={t} tone="neutral" />
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <h2 className="text-lg font-extrabold text-slate-950">Top Things to Work On</h2>
          <div className="mt-3 space-y-3">
            {site.findings.map((f, idx) => (
              <div key={f.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-950">
                    #{idx + 1} {f.title}
                  </span>
                  <StatusPill
                    label={f.severity.toUpperCase()}
                    tone={f.severity === "critical" || f.severity === "high" ? "rose" : "amber"}
                  />
                </div>
                <p className="mt-1 font-medium text-slate-600">{f.explanation}</p>
                <p className="mt-1.5 font-bold text-slate-900">Fix: {f.fix}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* CTA */}
      <GlassCard className="p-6 text-center">
        <h2 className="text-xl font-extrabold text-slate-950">
          We can help you get buyers, users and employees for this project. Would you like to continue?
        </h2>
        <p className="mt-2 text-sm font-medium text-slate-600">
          Sign in to claim this site, verify ownership, unlock Verified metrics, and list on the marketplace.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Continue &amp; Claim Site
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-slate-100"
          >
            Open Dashboard
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
