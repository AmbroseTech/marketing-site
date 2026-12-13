"use client";

import { useState } from "react";
import { GlassCard, StatusPill } from "@proofbase/ui";

interface ListingSummary {
  id: string;
  type: "SALE" | "COFOUNDER" | "HIRING";
  title: string;
  description: string;
  askingPriceUsd?: number;
  equityRange?: string;
  payRange?: string;
  dealStage?: string;
}

export function SiteActionsClient({
  siteId,
  domain,
  listings
}: {
  siteId: string;
  domain: string;
  listings: ListingSummary[];
}) {
  const [selectedListingId, setSelectedListingId] = useState<string | null>(
    listings[0]?.id ?? null
  );
  const [email, setEmail] = useState("");
  const [offerAmount, setOfferAmount] = useState("25000");
  const [message, setMessage] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [showReport, setShowReport] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedListing = listings.find((l) => l.id === selectedListingId) ?? null;

  async function submitAction(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedListing) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (selectedListing.type === "SALE") {
        const res = await fetch("/api/offers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            listingId: selectedListing.id,
            buyerEmail: email || undefined,
            amountUsd: Number(offerAmount),
            message: message || `Interested in acquiring ${domain}.`
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not submit offer.");
        setFeedback(`Offer submitted ($${Number(offerAmount).toLocaleString()}). The owner has been notified in their inbox.`);
        setMessage("");
      } else {
        const res = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            listingId: selectedListing.id,
            applicantEmail: email || undefined,
            roleTitle: selectedListing.title,
            fitScore: 4
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not submit application.");
        setFeedback(`Application sent for "${selectedListing.title}". You will receive automatic status updates.`);
        setMessage("");
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "site",
          targetId: siteId,
          targetLabel: domain,
          reason: reportReason,
          reporterEmail: email || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit report.");
      setFeedback("Abuse report submitted to the /admin moderation queue.");
      setReportReason("");
      setShowReport(false);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Report failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          {feedback}
        </div>
      )}

      {listings.length > 0 ? (
        <GlassCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-slate-900">Active Marketplace Listings</h2>
            <span className="text-xs font-bold text-slate-500">
              No escrow held by Proofbase · Direct owner inbox
            </span>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {listings.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedListingId(l.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  selectedListingId === l.id
                    ? "border-slate-900 bg-slate-50"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusPill
                    label={l.type}
                    tone={l.type === "SALE" ? "emerald" : l.type === "COFOUNDER" ? "indigo" : "sky"}
                  />
                  {l.askingPriceUsd && (
                    <span className="font-mono text-sm font-extrabold text-slate-900">
                      ${l.askingPriceUsd.toLocaleString()}
                    </span>
                  )}
                  {l.equityRange && (
                    <span className="font-mono text-xs font-bold text-slate-700">{l.equityRange}</span>
                  )}
                  {l.payRange && (
                    <span className="font-mono text-xs font-bold text-slate-700">{l.payRange}</span>
                  )}
                </div>
                <p className="mt-2 text-sm font-extrabold text-slate-900">{l.title}</p>
                <p className="mt-1 text-xs font-medium text-slate-600">{l.description}</p>
              </button>
            ))}
          </div>

          {selectedListing && (
            <form onSubmit={submitAction} className="mt-5 space-y-3 border-t border-slate-200 pt-5">
              <h3 className="text-sm font-extrabold text-slate-900">
                {selectedListing.type === "SALE"
                  ? `Make an Offer on ${selectedListing.title}`
                  : `Apply to ${selectedListing.title}`}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email (or signed-in session)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                {selectedListing.type === "SALE" && (
                  <input
                    type="number"
                    min={100}
                    value={offerAmount}
                    onChange={(e) => setOfferAmount(e.target.value)}
                    placeholder="Offer amount (USD)"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                )}
              </div>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  selectedListing.type === "SALE"
                    ? "Outline your acquisition timeline, preferred third-party escrow (e.g. Escrow.com), and questions..."
                    : "Share why you're a strong fit, links (GitHub/LinkedIn/X), and availability..."
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                {busy
                  ? "Submitting..."
                  : selectedListing.type === "SALE"
                    ? "Send Offer to Owner Inbox"
                    : "Submit Application"}
              </button>
            </form>
          )}
        </GlassCard>
      ) : (
        <GlassCard className="p-5">
          <p className="text-sm font-bold text-slate-700">
            No active marketplace listings for <span className="font-mono">{domain}</span> yet.
          </p>
        </GlassCard>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowReport((v) => !v)}
          className="text-xs font-bold text-slate-500 underline hover:text-rose-700"
        >
          Report fake ownership or abuse
        </button>
      </div>

      {showReport && (
        <GlassCard className="p-4">
          <form onSubmit={submitReport} className="space-y-3">
            <h3 className="text-sm font-extrabold text-rose-800">Report {domain}</h3>
            <textarea
              rows={2}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the issue (stolen domain, fake metrics, spam, etc.)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800"
            >
              Send to Moderation Queue
            </button>
          </form>
        </GlassCard>
      )}
    </div>
  );
}
