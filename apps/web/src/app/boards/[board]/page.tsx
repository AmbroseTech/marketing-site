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
        <h1 className="mt-2 text-3xl font-bold text-white">{meta.title}</h1>
        <p className="mt-1 text-sm text-slate-400">{meta.subtitle}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const site = store.sites.find((s) => s.id === item.siteId);
          return (
            <GlassCard key={item.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-cyan-300">{item.domain}</span>
                <StatusPill label="Verified Owner" tone="emerald" />
              </div>
              <h2 className="text-lg font-semibold text-white">{item.title}</h2>
              <p className="text-xs text-slate-300">{item.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
                <span className="font-mono text-sm font-bold text-emerald-300">
                  {item.askingPriceUsd
                    ? `Asking $${item.askingPriceUsd.toLocaleString()}`
                    : item.equityRange || item.payRange}
                </span>
                {site && (
                  <Link href={`/report/${site.slug}`} className="text-cyan-300 hover:underline">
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
