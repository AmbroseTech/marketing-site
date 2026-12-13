"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { GlassCard, StatusPill } from "@proofbase/ui";

export interface BoardItem {
  id: string;
  siteId: string;
  siteSlug: string;
  siteScore: number;
  domain: string;
  categorySlug: string;
  categoryName: string;
  type: "SALE" | "COFOUNDER" | "HIRING";
  title: string;
  description: string;
  askingPriceUsd?: number;
  equityRange?: string;
  payRange?: string;
  dealStage?: string;
  estWorthLow?: number;
  estWorthHigh?: number;
  createdAt: string;
}

export function BoardExplorerClient({
  items,
  categories
}: {
  items: BoardItem[];
  categories: Array<{ slug: string; name: string }>;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "score" | "price_asc" | "price_desc">("newest");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (category !== "all" && item.categorySlug !== category) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.domain.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "score") return b.siteScore - a.siteScore;
      if (sortBy === "price_asc") return (a.askingPriceUsd ?? 0) - (b.askingPriceUsd ?? 0);
      if (sortBy === "price_desc") return (b.askingPriceUsd ?? 0) - (a.askingPriceUsd ?? 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, query, category, sortBy]);

  return (
    <div className="space-y-5">
      <GlassCard className="p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search listings, domains, skills..."
              className="w-full bg-transparent text-xs font-semibold text-slate-950 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900"
          >
            <option value="newest">Sort: Newest</option>
            <option value="score">Sort: Highest Site Score</option>
            <option value="price_asc">Sort: Price Low → High</option>
            <option value="price_desc">Sort: Price High → Low</option>
          </select>
        </div>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => (
          <GlassCard key={item.id} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-slate-900">{item.domain}</span>
                <StatusPill label={item.categoryName} tone="neutral" />
              </div>
              <StatusPill label="Verified Owner" tone="emerald" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-950">{item.title}</h2>
            <p className="text-xs font-medium text-slate-600">{item.description}</p>
            {item.type === "SALE" && item.estWorthLow && item.estWorthHigh && (
              <p className="font-mono text-[11px] font-semibold text-slate-500">
                Estimated worth: ${item.estWorthLow.toLocaleString()} – $
                {item.estWorthHigh.toLocaleString()}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="font-mono text-sm font-extrabold text-emerald-700">
                {item.askingPriceUsd
                  ? `Asking $${item.askingPriceUsd.toLocaleString()}`
                  : item.equityRange || item.payRange}
              </span>
              <div className="flex items-center gap-3">
                <Link
                  href={`/report/${item.siteSlug}`}
                  className="font-bold text-slate-600 hover:text-slate-950"
                >
                  Score {item.siteScore}
                </Link>
                <Link
                  href={`/site/${item.siteSlug}`}
                  className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  {item.type === "SALE" ? "Make Offer →" : "Apply Now →"}
                </Link>
              </div>
            </div>
          </GlassCard>
        ))}

        {filtered.length === 0 && (
          <GlassCard className="col-span-full p-8 text-center">
            <p className="text-sm font-bold text-slate-700">No listings match your current filters.</p>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
