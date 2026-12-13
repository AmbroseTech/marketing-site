"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@proofbase/ui";

interface VerifiedSiteOption {
  id: string;
  domain: string;
  title: string;
}

export function NewListingClient({ sites }: { sites: VerifiedSiteOption[] }) {
  const router = useRouter();
  const [siteId, setSiteId] = useState(sites[0]?.id ?? "");
  const [type, setType] = useState<"SALE" | "COFOUNDER" | "HIRING">("SALE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [askingPriceUsd, setAskingPriceUsd] = useState("25000");
  const [equityRange, setEquityRange] = useState("15% – 25%");
  const [payRange, setPayRange] = useState("$2,500 – $4,000 / mo (Remote)");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId,
          type,
          title,
          description,
          askingPriceUsd: type === "SALE" ? Number(askingPriceUsd) : undefined,
          equityRange: type === "COFOUNDER" ? equityRange : undefined,
          payRange: type === "HIRING" ? payRange : undefined
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in required to publish a listing.");
      const boardSlug = type === "SALE" ? "for-sale" : type === "COFOUNDER" ? "cofounders" : "hiring";
      router.push(`/boards/${boardSlug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish listing.");
      setBusy(false);
    }
  }

  return (
    <GlassCard className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Verified Site
            </label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-950"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.domain} — {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Board Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-950"
            >
              <option value="SALE">For Sale (Acquisition)</option>
              <option value="COFOUNDER">Co-founders Wanted</option>
              <option value="HIRING">Hiring (Paid / Equity / Remote)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Listing Headline
          </label>
          <input
            type="text"
            required
            minLength={5}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === "SALE"
                ? "e.g. Profitable SaaS with 91 Proofbase Score & Verified Traffic"
                : type === "COFOUNDER"
                  ? "e.g. Technical Co-founder (Next.js + Postgres)"
                  : "e.g. Senior Full-Stack Engineer (Remote)"
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-950"
          />
        </div>

        {type === "SALE" && (
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Asking Price (USD)
            </label>
            <input
              type="number"
              min={100}
              required
              value={askingPriceUsd}
              onChange={(e) => setAskingPriceUsd(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-950"
            />
          </div>
        )}

        {type === "COFOUNDER" && (
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Equity Range
            </label>
            <input
              type="text"
              required
              value={equityRange}
              onChange={(e) => setEquityRange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-950"
            />
          </div>
        )}

        {type === "HIRING" && (
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Compensation / Location
            </label>
            <input
              type="text"
              required
              value={payRange}
              onChange={(e) => setPayRange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-950"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Details &amp; Requirements
          </label>
          <textarea
            rows={4}
            required
            minLength={15}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share traction, tech stack, role expectations, or what's included in the handover..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-950"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || sites.length === 0}
          className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {busy ? "Publishing..." : "Publish Listing (Active for 60 Days)"}
        </button>
      </form>
    </GlassCard>
  );
}
