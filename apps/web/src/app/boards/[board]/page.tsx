import Link from "next/link";
import { notFound } from "next/navigation";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const BOARD_MAP: Record<string, { type: "SALE" | "COFOUNDER" | "HIRING"; title: string; subtitle: string }> = {
  "for-sale": { type: "SALE", title: "Sites for sale", subtitle: "Find projects listed by verified owners. Buyers and sellers choose any third-party escrow service." },
  cofounders: { type: "COFOUNDER", title: "Co-founders wanted", subtitle: "Meet verified builders looking for technical, growth, or domain co-founders." },
  hiring: { type: "HIRING", title: "Hiring board", subtitle: "Explore paid, equity, and remote opportunities from verified site owners." }
};

export default async function BoardPage({ params }: { params: Promise<{ board: string }> }) {
  const { board } = await params;
  const meta = BOARD_MAP[board];
  if (!meta) notFound();
  const store = getStore();
  const items = store.listings.filter((listing) => listing.type === meta.type && listing.status === "ACTIVE");

  return (
    <div className="space-y-6">
      <div><StatusPill label={meta.type + " board"} tone="cyan" /><h1 className="mt-2 text-3xl font-bold text-white">{meta.title}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{meta.subtitle}</p></div>
      {items.length > 0 ? <div className="grid gap-4 md:grid-cols-2">{items.map((item) => {
        const site = store.sites.find((record) => record.id === item.siteId);
        return <GlassCard key={item.id} className="space-y-3 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="break-all font-mono text-xs text-cyan-300">{item.domain}</span><StatusPill label="Verified owner" tone="emerald" /></div><h2 className="text-lg font-semibold text-white">{item.title}</h2><p className="text-sm leading-6 text-slate-300">{item.description}</p><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3 text-xs"><span className="font-mono text-sm font-bold text-emerald-300">{item.askingPriceUsd ? "Asking $" + item.askingPriceUsd.toLocaleString() : item.equityRange || item.payRange || "Details on request"}</span>{site && <Link href={"/report/" + site.slug} className="text-cyan-300 hover:underline">View report (score {site.overallScore})</Link>}</div></GlassCard>;
      })}</div> : <GlassCard className="p-6 text-center sm:p-8"><h2 className="text-lg font-semibold text-white">No active listings yet</h2><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-400">Check back soon. Owners must verify their sites before they can post a sale, co-founder, or hiring opportunity.</p><Link href="/leaderboards" className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-cyan-400/30 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">Explore site rankings</Link></GlassCard>}
    </div>
  );
}