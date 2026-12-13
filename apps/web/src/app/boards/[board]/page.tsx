import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const BOARD_MAP: Record<string, { type: "SALE" | "COFOUNDER" | "HIRING"; title: string; subtitle: string }> = {
  "for-sale": {
    type: "SALE",
    title: "Sites For Sale",
    subtitle: "Verified sites listed by their owners. Deals use third-party escrow; Proofbase never holds user funds."
  },
  cofounders: {
    type: "COFOUNDER",
    title: "Co-founders Wanted",
    subtitle: "Join verified builders looking for technical, growth, or domain co-founders."
  },
  hiring: {
    type: "HIRING",
    title: "Hiring Board",
    subtitle: "Paid, equity, and remote opportunities posted by verified site owners."
  }
};

export default async function BoardPage({ params }: { params: Promise<{ board: string }> }) {
  const { board } = await params;
  const meta = BOARD_MAP[board];
  if (!meta) notFound();

  const store = getStore();
  const items = store.listings.filter((l) => l.type === meta.type && l.status === "ACTIVE");

  return (
    <div className="space-y-6">
      <div>
        <StatusPill label={`${meta.type} BOARD`} tone="cyan" />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{meta.title}</h1>
        <p className="mt-1 text-sm font-medium text-slate-600">{meta.subtitle}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const site = store.sites.find((s) => s.id === item.siteId);
          return (
            <GlassCard key={item.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-700">{item.domain}</span>
                <StatusPill label="Verified Owner" tone="emerald" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-950">{item.title}</h2>
              <p className="text-xs font-medium text-slate-600">{item.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                <span className="font-mono text-sm font-extrabold text-emerald-700">
                  {item.askingPriceUsd
                    ? `Asking $${item.askingPriceUsd.toLocaleString()}`
                    : item.equityRange || item.payRange}
                </span>
                {site && (
                  <Link href={`/report/${site.slug}`} className="font-bold text-slate-950 underline hover:text-slate-700">
                    View Report (Score {site.overallScore}) →
                  </Link>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
