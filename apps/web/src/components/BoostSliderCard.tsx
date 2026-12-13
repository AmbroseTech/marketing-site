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

function detectCardBrand(digits: string): "Visa" | "Mastercard" | "Debit Card" {
  if (digits.startsWith("4")) return "Visa";
  const prefix2 = Number(digits.slice(0, 2));
  const prefix4 = Number(digits.slice(0, 4));
  if ((prefix2 >= 51 && prefix2 <= 55) || (prefix4 >= 2221 && prefix4 <= 2720)) {
    return "Mastercard";
  }
  return "Debit Card";
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function BoostSliderCard({
  tiers,
  ugxRate,
  siteId,
  siteDomain,
  isVerified = true
}: {
  tiers: Tier[];
  ugxRate: number;
  siteId?: string;
  siteDomain?: string;
  isVerified?: boolean;
}) {
  const [amountUsd, setAmountUsd] = useState(35);
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeTier =
    tiers.find((t) => amountUsd >= t.minUsd && amountUsd <= t.maxUsd) ?? tiers[0]!;
  const estReachLow = amountUsd * 110;
  const estReachHigh = amountUsd * 190;

  const digits = cardNumber.replace(/\D/g, "");
  const cardBrand = detectCardBrand(digits);

  async function checkoutBoost(e: React.FormEvent) {
    e.preventDefault();
    if (!siteId) return;
    setErrorMsg(null);
    setStatusMsg(null);

    if (digits.length < 13 || digits.length > 16) {
      setErrorMsg("Enter a valid 13–16 digit Visa, Mastercard, or debit card number.");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      setErrorMsg("Enter card expiry in MM/YY format.");
      return;
    }
    if (cvc.replace(/\D/g, "").length < 3) {
      setErrorMsg("Enter a valid 3 or 4 digit CVC.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/boosts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId,
          amountUsd,
          currency: "USD",
          cardBrand,
          cardLast4: digits.slice(-4)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in required to activate boost.");
      setStatusMsg(
        `Payment confirmed (${cardBrand} •••• ${digits.slice(-4)} · Ref ${data.payment.merchantReference}). ${data.tier.name} boost ($${amountUsd}) is now active.`
      );
      setCardNumber("");
      setExpiry("");
      setCvc("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Card payment failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-950">
            Boost Visibility {siteDomain ? `· ${siteDomain}` : ""}
          </h2>
          <p className="text-xs font-medium text-slate-600">
            Featured slots only — never changes organic rank. Pay with Mastercard, Visa, or Debit Card.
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
          <strong className="font-bold text-slate-950">Estimated Reach:</strong>{" "}
          {estReachLow.toLocaleString()} – {estReachHigh.toLocaleString()} impressions (Estimated,
          never guaranteed)
        </p>
      </div>

      {siteId && (
        <form onSubmit={checkoutBoost} className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Card Details
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-600">
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5">VISA</span>
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5">MASTERCARD</span>
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5">DEBIT</span>
            </div>
          </div>

          <input
            type="text"
            value={cardName}
            onChange={(e) => setCardName(e.target.value)}
            placeholder="Cardholder name"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
          />

          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-number"
              value={cardNumber}
              onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
              placeholder="Card number (Visa, Mastercard, or Debit)"
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-24 font-mono text-xs font-bold text-slate-950 placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
            />
            {digits.length > 0 && (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                {cardBrand}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              placeholder="MM/YY"
              required
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-950 placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
            />
            <input
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              maxLength={4}
              value={cvc}
              onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="CVC"
              required
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-950 placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:border-slate-950 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !isVerified}
            className="w-full rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {!isVerified
              ? "Verify Ownership First to Boost"
              : busy
                ? "Processing Card Payment..."
                : `Pay $${amountUsd} by Card`}
          </button>

          {errorMsg && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
              {statusMsg}
            </p>
          )}
        </form>
      )}
    </GlassCard>
  );
}
