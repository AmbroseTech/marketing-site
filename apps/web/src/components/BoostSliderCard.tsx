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
          <h2 className="text-lg font-semibold text-white">Boost Visibility (Pesapal)</h2>
          <p className="text-xs text-slate-400">
            Featured slots only — never changes organic rank. Pesapal remains the payment provider.
          </p>
        </div>
        <StatusPill label={`${activeTier.name} Tier`} tone="violet" />
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-3xl font-bold text-cyan-300">${amountUsd}</span>
          <span className="font-mono text-xs text-slate-400">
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
          className="w-full accent-cyan-400"
        />
        <div className="flex justify-between font-mono text-[11px] text-slate-500">
          <span>$3 Spark</span>
          <span>$30 Surge</span>
          <span>$80 Orbit</span>
          <span>$200 Apex</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs space-y-1">
        <p className="text-slate-200">
          <strong>Placements:</strong> {activeTier.placements}
        </p>
        <p className="text-slate-400">
          <strong>Estimated Reach:</strong> {estReachLow.toLocaleString()} – {estReachHigh.toLocaleString()} impressions (Estimated, never guaranteed)
        </p>
      </div>
    </GlassCard>
  );
}
