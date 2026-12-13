import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusPill } from "@proofbase/ui";
import { getStore } from "@/lib/store";
import { BoardExplorerClient, type BoardItem } from "@/components/BoardExplorerClient";

export const dynamic = "force-dynamic";

const BOARD_MAP: Record<
  string,
  { type: "SALE" | "COFOUNDER" | "HIRING"; title: string; subtitle: string }
> = {
  "for-sale": {
    type: "SALE",
    title: "Sites For Sale",
    subtitle:
      "Verified sites listed by their owners. Deals close via third-party escrow; Proofbase never holds user funds."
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
  const items: BoardItem[] = store.listings
    .filter((l) => l.type === meta.type && l.status === "ACTIVE")
    .map((l) => {
      const site = store.sites.find((s) => s.id === l.siteId);
      const cat = store.categories.find((c) => c.slug === l.categorySlug);
      return {
        id: l.id,
        siteId: l.siteId,
        siteSlug: site?.slug ?? l.domain,
        siteScore: site?.overallScore ?? 0,
        domain: l.domain,
        categorySlug: l.categorySlug,
        categoryName: cat?.name ?? l.categorySlug,
        type: l.type,
        title: l.title,
        description: l.description,
        askingPriceUsd: l.askingPriceUsd,
        equityRange: l.equityRange,
        payRange: l.payRange,
        dealStage: l.dealStage,
        estWorthLow: site?.valuation.lowUsd,
        estWorthHigh: site?.valuation.highUsd,
        createdAt: l.createdAt
      };
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <StatusPill label={`${meta.type} BOARD`} tone="cyan" />
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{meta.title}</h1>
          <p className="mt-1 text-sm font-medium text-slate-600">{meta.subtitle}</p>
        </div>
        <Link
          href="/dashboard/listings/new"
          className="rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          + Post a Listing
        </Link>
      </div>

      <BoardExplorerClient
        items={items}
        categories={store.categories.filter((c) => c.isActive).map((c) => ({ slug: c.slug, name: c.name }))}
      />
    </div>
  );
}
