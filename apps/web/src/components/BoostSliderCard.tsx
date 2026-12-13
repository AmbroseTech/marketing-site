"use client";

import { useState } from "react";
import { GlassCard, StatusPill } from "@proofbase/ui";

interface Tier {
  id: string;
  name: string;
  minUsd: number;
  maxUsd: number;
  durationDays: number;
  placements: string;
}

export function BoostSliderCard({ tiers, ugxRate }: { tiers: Tier[]; ugxRate: number }) {
  const [amountUsd, setAmountUsd] = useState(35);
  const activeTier =
    tiers.find((t) => amountUsd >= t.minUsd && amountUsd <= t.maxUsd) ?? tiers[0]!;
  const estReachLow = amountUsd * 110;
  const estReachHigh = amountUsd * 190;

  return (
    <GlassCard className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-slate-950">Boost Visibility (Pesapal)</h2>
          <p className="text-xs font-medium text-slate-600">
            Featured slots only — never changes organic rank. Cards &amp; MTN/Airtel Mobile Money.
          </p>
        </div>
        <StatusPill label={`${activeTier.name} Tier`} tone="violet" />
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-3xl font-extrabold text-slate-950">${amountUsd}</span>
          <span className="font-mono text-xs font-bold text-slate-600">
            ≈ UGX {(amountUsd * ugxRate).toLocaleString()} · {activeTier.durationDays} days
          </span>
        </div>
        <input
          type="range"
          min={3}
          max={200}
          step={1}
          value={amountUsd}
          onChange={(e) => setAmountUsd(Number(e.target.value))}
          aria-label="Boost budget in USD"
          className="w-full accent-slate-950"
        />
        <div className="flex justify-between font-mono text-[11px] font-semibold text-slate-500">
          <span>$3 Spark</span>
          <span>$30 Surge</span>
          <span>$80 Orbit</span>
          <span>$200 Apex</span>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
        <p className="font-medium text-slate-800">
          <strong className="font-bold text-slate-950">Placements:</strong> {activeTier.placements}
        </p>
        <p className="font-medium text-slate-600">
          <strong className="font-bold text-slate-950">Estimated Reach:</strong> {estReachLow.toLocaleString()} – {estReachHigh.toLocaleString()} impressions (Estimated, never guaranteed)
        </p>
      </div>
    </GlassCard>
  );
}
