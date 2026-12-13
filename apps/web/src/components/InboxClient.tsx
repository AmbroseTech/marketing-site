"use client";

import { useState } from "react";
import { GlassCard, StatusPill } from "@proofbase/ui";
import type { ApplicationRecord, OfferRecord } from "@/lib/store";

const APP_STAGES: ApplicationRecord["status"][] = [
  "NEW",
  "SHORTLISTED",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED"
];

export function InboxClient({
  initialOffers,
  initialApplications
}: {
  initialOffers: OfferRecord[];
  initialApplications: ApplicationRecord[];
}) {
  const [offers, setOffers] = useState(initialOffers);
  const [applications, setApplications] = useState(initialApplications);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function updateOffer(offerId: string, status: OfferRecord["status"]) {
    setBusyId(offerId);
    setNotice(null);
    try {
      const res = await fetch("/api/offers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId, status })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in required to update offers.");
      setOffers((prev) => prev.map((o) => (o.id === offerId ? data.offer : o)));
      setNotice(`Offer ${offerId} updated to ${status}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to update offer.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateApp(
    applicationId: string,
    status: ApplicationRecord["status"],
    fitScore?: number
  ) {
    setBusyId(applicationId);
    setNotice(null);
    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status, fitScore })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in required to update applications.");
      setApplications((prev) => prev.map((a) => (a.id === applicationId ? data.application : a)));
      setNotice(`Application moved to ${status}. Automatic applicant status update queued.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to update application.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {notice && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-xs">
          {notice}
        </div>
      )}

      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-950">
              Acquisition Offers ({offers.length})
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Contact details stay hidden until accepted. Deals close via third-party escrow (Proofbase holds zero funds).
            </p>
          </div>
          <StatusPill label="Third-Party Escrow Only" tone="emerald" />
        </div>

        <div className="mt-4 space-y-3">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-slate-950">
                    ${offer.amountUsd.toLocaleString()}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700">{offer.domain}</span>
                  <StatusPill
                    label={offer.status}
                    tone={
                      offer.status === "ACCEPTED" || offer.status === "IN_ESCROW"
                        ? "emerald"
                        : offer.status === "DECLINED"
                          ? "rose"
                          : "amber"
                    }
                  />
                </div>
                <p className="text-xs font-medium text-slate-700">{offer.message}</p>
                <p className="text-[11px] font-semibold text-slate-500">
                  Buyer: {offer.buyerEmail}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["ACCEPTED", "COUNTERED", "IN_ESCROW", "DECLINED"] as const).map((nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    disabled={busyId === offer.id || offer.status === nextStatus}
                    onClick={() => updateOffer(offer.id, nextStatus)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-40 ${
                      nextStatus === "ACCEPTED"
                        ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
                        : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {nextStatus.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-950">
              Co-founder &amp; Hiring Pipeline ({applications.length})
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Move applicants across Kanban stages; every stage change triggers an automatic status update.
            </p>
          </div>
          <StatusPill label="Kanban Feedback Loop" tone="sky" />
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-5">
          {APP_STAGES.map((stage) => {
            const stageApps = applications.filter((a) => a.status === stage);
            return (
              <div key={stage} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    {stage}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {stageApps.length}
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {stageApps.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs"
                    >
                      <p className="text-xs font-extrabold text-slate-950">{app.roleTitle}</p>
                      <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-slate-600">
                        {app.applicantEmail}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <StatusPill label={app.type} tone="indigo" />
                        <span className="font-mono text-[11px] font-extrabold text-slate-800">
                          Fit {app.fitScore}/5
                        </span>
                      </div>
                      <select
                        aria-label={`Stage for ${app.applicantEmail}`}
                        value={app.status}
                        disabled={busyId === app.id}
                        onChange={(e) =>
                          updateApp(app.id, e.target.value as ApplicationRecord["status"], app.fitScore)
                        }
                        className="mt-2.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-900"
                      >
                        {APP_STAGES.map((st) => (
                          <option key={st} value={st}>
                            Move to {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                  {stageApps.length === 0 && (
                    <p className="py-4 text-center text-[11px] font-medium text-slate-400">Empty</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
