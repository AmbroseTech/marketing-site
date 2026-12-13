"use client";

import { useState } from "react";
import { GlassCard, StatusPill } from "@proofbase/ui";

export function SiteVerifyClient({
  siteId,
  domain,
  initialVerifiedAt,
  token
}: {
  siteId: string;
  domain: string;
  initialVerifiedAt: string | null;
  token: string;
}) {
  const [verifiedAt, setVerifiedAt] = useState(initialVerifiedAt);
  const [method, setMethod] = useState<"DNS_TXT" | "WELL_KNOWN_FILE" | "META_TAG">("DNS_TXT");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function runVerification() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, method })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in required to verify ownership.");
      setVerifiedAt(data.site.verifiedAt);
      setMessage(`Ownership verified via ${method}. Listings, boosts, and Verified rankings unlocked.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard className="p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-950">Ownership Verification</h2>
          <p className="text-xs font-medium text-slate-600">
            Required before listing on boards or purchasing boosts. Re-checked automatically every 30 days.
          </p>
        </div>
        <StatusPill
          label={verifiedAt ? "Verified Owner" : "Unverified"}
          tone={verifiedAt ? "emerald" : "amber"}
        />
      </div>

      {message && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900">
          {message}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {(
          [
            {
              id: "DNS_TXT",
              label: "1. DNS TXT Record",
              snippet: `proofbase-verify=${token}`
            },
            {
              id: "WELL_KNOWN_FILE",
              label: "2. Well-Known File",
              snippet: `https://${domain}/.well-known/proofbase-${token}.txt`
            },
            {
              id: "META_TAG",
              label: "3. HTML Meta Tag",
              snippet: `<meta name="proofbase-verify" content="${token}" />`
            }
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMethod(opt.id)}
            className={`rounded-xl border p-3.5 text-left transition ${
              method === opt.id
                ? "border-slate-900 bg-slate-50"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <p className="text-xs font-extrabold text-slate-950">{opt.label}</p>
            <p className="mt-1.5 break-all font-mono text-[11px] font-semibold text-slate-600">
              {opt.snippet}
            </p>
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={runVerification}
        className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {busy ? "Checking..." : verifiedAt ? `Re-verify via ${method}` : `Verify Ownership via ${method}`}
      </button>
    </GlassCard>
  );
}
