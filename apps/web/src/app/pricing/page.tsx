import Link from "next/link";
import { GlassCard, StatusPill } from "@proofbase/ui";
import { EXCHANGE_RATES, getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function PricingPage() {
  const store = getStore();
  const tiers = store.boostTiers.filter((t) => t.isActive);

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <StatusPill label="Transparent Fees · Mastercard, Visa & Debit Cards" tone="sky" />
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900">
          Free Full Scans. Honest Platform Fees Only.
        </h1>
        <p className="mt-2 text-base font-medium text-slate-600">
          Scanning any public website and viewing the full report is free forever with no account required.
          Proofbase never holds buyer or seller funds and never lets paid boosts alter organic rank.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Public Scanner</p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">$0</p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Passive scan, full score breakdown, valuation range, top 20 fixes, and public report link.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Scan a Site Free
          </Link>
        </GlassCard>

        <GlassCard className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Boost Visibility (Verified Sites)
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">$3 – $200</p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Slide to pick your budget in USD, UGX, or KES and pay by Mastercard, Visa, or debit card. Featured slots only.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Open Boost Slider
          </Link>
        </GlassCard>

        <GlassCard className="p-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Marketplace & Deals
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">0% Escrow</p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Proofbase never holds user funds. Buyers and sellers close through their preferred third-party escrow.
          </p>
          <Link
            href="/boards/for-sale"
            className="mt-5 inline-block rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Browse Boards
          </Link>
        </GlassCard>
      </div>

      <GlassCard className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">Boost Visibility Tiers (Live Admin Config)</h2>
          <p className="text-xs font-medium text-slate-500">
            Configured live in /admin. Refunded in full if Proofbase fails to deliver placement.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-5 py-3">Tier</th>
                <th className="px-5 py-3">USD Range</th>
                <th className="px-5 py-3">Approx. UGX</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Featured Placements</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {tiers.map((tier) => (
                <tr key={tier.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-extrabold text-slate-900">{tier.name}</td>
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                    ${tier.minUsd} – ${tier.maxUsd}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-600">
                    UGX {(tier.minUsd * EXCHANGE_RATES.UGX).toLocaleString()} –{" "}
                    {(tier.maxUsd * EXCHANGE_RATES.UGX).toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-700">
                    {tier.durationDays} days
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{tier.placements}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
