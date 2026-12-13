"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Flag,
  Globe,
  Layers,
  PauseCircle,
  PlayCircle,
  Radar,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users
} from "lucide-react";
import { GlassCard, StatusPill } from "@proofbase/ui";

interface AdminOverviewData {
  admin: { email: string; name: string };
  kpis: {
    totalSites: number;
    verifiedSites: number;
    scansTotal: number;
    activeListings: number;
    activeBoosts: number;
    totalRevenueUsd: number;
    totalRevenueUgx: number;
    openAbuseReports: number;
    totalUsers: number;
    totalOffers: number;
    totalApplications: number;
  };
  queueHealth: {
    queued: number;
    running: number;
    completed: number;
    failed: number;
    avgDurationMs: number;
  };
  categoryBreakdown: Array<{ slug: string; name: string; isActive: boolean; sitesCount: number }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: "USER" | "ADMIN";
    country: string;
    verifiedSitesCount: number;
    responseRatePct: number;
    createdAt: string;
  }>;
  sites: Array<{
    id: string;
    domain: string;
    slug: string;
    title: string;
    categoryName: string;
    status: "ACTIVE" | "PAUSED" | "FLAGGED";
    verifiedAt: string | null;
    overallScore: number;
    valuation: { lowUsd: number; highUsd: number; label: string };
  }>;
  scans: Array<{
    id: string;
    domain: string;
    status: string;
    stage: string;
    progress: number;
    overallScore: number | null;
    crawlPages: number;
    durationMs: number;
    startedAt: string;
  }>;
  listings: Array<{
    id: string;
    domain: string;
    type: string;
    status: string;
    title: string;
    askingPriceUsd?: number;
    equityRange?: string;
    payRange?: string;
    dealStage?: string;
    offersCount: number;
    applicationsCount: number;
  }>;
  offers: Array<{
    id: string;
    domain: string;
    buyerEmail: string;
    amountUsd: number;
    status: string;
    createdAt: string;
  }>;
  applications: Array<{
    id: string;
    domain: string;
    type: string;
    applicantEmail: string;
    roleTitle: string;
    status: string;
    fitScore: number;
    createdAt: string;
  }>;
  boostTiers: Array<{
    id: string;
    name: string;
    minUsd: number;
    maxUsd: number;
    durationDays: number;
    rotationWeight: number;
    placements: string;
    isActive: boolean;
  }>;
  boosts: Array<{
    id: string;
    domain: string;
    amountUsd: number;
    tier: string;
    status: string;
    impressions: number;
    endsAt: string;
  }>;
  payments: Array<{
    id: string;
    userEmail: string;
    merchantReference: string;
    trackingId: string;
    purpose: string;
    amountUsd: number;
    localAmount: number;
    localCurrency: string;
    status: string;
    createdAt: string;
  }>;
  abuseReports: Array<{
    id: string;
    reporterEmail: string;
    targetType: string;
    targetLabel: string;
    reason: string;
    status: string;
    resolution?: string;
    createdAt: string;
  }>;
  featureFlags: Array<{
    key: string;
    label: string;
    description: string;
    enabled: boolean;
  }>;
  auditLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    target: string;
    detail: string;
    ts: string;
  }>;
}

type TabKey =
  | "overview"
  | "activity"
  | "scans"
  | "sites"
  | "marketplace"
  | "moderation"
  | "revenue"
  | "config";

const TABS: Array<{ key: TabKey; label: string; icon: typeof Activity }> = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "activity", label: "Live Activity", icon: Activity },
  { key: "scans", label: "Scans & Queue", icon: Radar },
  { key: "sites", label: "Sites & Users", icon: Globe },
  { key: "marketplace", label: "Marketplace", icon: Briefcase },
  { key: "moderation", label: "Moderation", icon: ShieldAlert },
  { key: "revenue", label: "Revenue & Boosts", icon: CreditCard },
  { key: "config", label: "Categories & Flags", icon: Sliders }
];

export function AdminDashboardClient({
  initialAuthenticated,
  initialEmail
}: {
  initialAuthenticated: boolean;
  initialEmail: string | null;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(initialAuthenticated);
  const [toast, setToast] = useState<string | null>(null);
  const [siteQuery, setSiteQuery] = useState("");
  const [auditFilter, setAuditFilter] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [quickScanUrl, setQuickScanUrl] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 403) {
        setAuthenticated(false);
        setData(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewData;
        setData(json);
        setAuthenticated(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void fetchOverview();
    }
  }, [authenticated, fetchOverview]);

  async function signInAsAmbrose() {
    setSigningIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "ambroseabaasa1@gmail.com",
          name: "Ambrose Abaasa"
        })
      });
      if (res.ok) {
        setAuthenticated(true);
        showToast("Signed in as ambroseabaasa1@gmail.com (ADMIN)");
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleModeration(reportId: string, action: "resolve" | "dismiss" | "pause_target") {
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, action })
    });
    if (res.ok) {
      showToast(`Moderation action "${action}" applied and logged.`);
      await fetchOverview();
    }
  }

  async function handleSiteUpdate(
    siteId: string,
    payload: { status?: "ACTIVE" | "PAUSED" | "FLAGGED"; verified?: boolean }
  ) {
    const res = await fetch("/api/admin/sites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId, ...payload })
    });
    if (res.ok) {
      showToast("Site status updated.");
      await fetchOverview();
    }
  }

  async function handleToggleFlag(key: string, enabled: boolean) {
    if (!window.confirm(`${enabled ? "Turn on" : "Turn off"} ${key}? This change applies to users immediately.`)) return;
    const res = await fetch("/api/admin/flags", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, enabled })
    });
    if (res.ok) {
      showToast(`Feature flag "${key}" ${enabled ? "enabled" : "disabled"}.`);
      await fetchOverview();
    }
  }

  async function handleToggleCategory(slug: string, isActive: boolean) {
    const res = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, isActive })
    });
    if (res.ok) {
      showToast(`Category "${slug}" updated.`);
      await fetchOverview();
    }
  }

  async function handleAddCategory() {
    if (!newCategoryName.trim()) return;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName.trim() })
    });
    if (res.ok) {
      setNewCategoryName("");
      showToast("Category created.");
      await fetchOverview();
    }
  }

  async function handleUpdateTier(tier: AdminOverviewData["boostTiers"][number]) {
    const res = await fetch("/api/admin/tiers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: tier.id,
        durationDays: tier.durationDays,
        rotationWeight: tier.rotationWeight,
        placements: tier.placements,
        isActive: tier.isActive
      })
    });
    if (res.ok) {
      showToast(`Saved ${tier.name} boost tier.`);
      await fetchOverview();
    }
  }

  async function handleQuickScan() {
    if (!quickScanUrl.trim()) return;
    const res = await fetch("/api/scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: quickScanUrl.trim() })
    });
    if (res.ok) {
      setQuickScanUrl("");
      showToast("Scan completed and recorded in activity log.");
      await fetchOverview();
    } else {
      const err = (await res.json()) as { error?: string };
      showToast(err.error || "Scan rejected.");
    }
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <GlassCard className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-violet-500/30 border border-cyan-400/30">
            <ShieldCheck className="h-7 w-7 text-cyan-300" />
          </div>
          <h1 className="text-2xl font-bold text-white">Proofbase Admin Command Center</h1>
          <p className="mt-2 text-sm text-slate-300">
            Restricted to platform administrator{" "}
            <span className="font-mono text-cyan-300">ambroseabaasa1@gmail.com</span>.
          </p>
          {initialEmail && initialEmail !== "ambroseabaasa1@gmail.com" && (
            <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              Currently signed in as <span className="font-mono">{initialEmail}</span>, which does not have ADMIN privileges.
            </p>
          )}
          <button
            type="button"
            onClick={signInAsAmbrose}
            disabled={signingIn}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-95 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {signingIn ? "Authenticating..." : "Sign in as ambroseabaasa1@gmail.com"}
          </button>
        </GlassCard>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-900/80 border border-slate-800" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const filteredSites = data.sites.filter(
    (s) =>
      s.domain.toLowerCase().includes(siteQuery.toLowerCase()) ||
      s.categoryName.toLowerCase().includes(siteQuery.toLowerCase())
  );

  const filteredLogs = data.auditLogs.filter(
    (log) =>
      log.action.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.actorEmail.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.target.toLowerCase().includes(auditFilter.toLowerCase()) ||
      log.detail.toLowerCase().includes(auditFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <StatusPill label="ADMIN COMMAND CENTER" tone="cyan" />
            <StatusPill label={data.admin.email} tone="violet" />
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Platform Operations &amp; Live Telemetry
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time oversight across scans, verified sites, marketplace deals, Pesapal revenue, moderation, and feature flags.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/features" className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-100 transition hover:bg-violet-500/20">Feature switches</Link>
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-1.5">
            <input
              type="text"
              value={quickScanUrl}
              onChange={(e) => setQuickScanUrl(e.target.value)}
              placeholder="Quick scan URL..."
              className="w-40 bg-transparent text-xs text-white placeholder-slate-500 outline-none"
            />
            <button
              type="button"
              onClick={handleQuickScan}
              className="rounded-lg bg-cyan-400/20 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-400/30"
            >
              Scan
            </button>
          </div>
          <button
            type="button"
            onClick={() => void fetchOverview()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-200">
          {toast}
        </div>
      )}

      {/* Bento KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sites Tracked</span>
            <Globe className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{data.kpis.totalSites}</p>
          <p className="mt-1 text-xs text-emerald-300">
            {data.kpis.verifiedSites} Verified · {data.kpis.totalSites - data.kpis.verifiedSites} Unverified
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Scans &amp; Queue</span>
            <Radar className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{data.kpis.scansTotal}</p>
          <p className="mt-1 text-xs text-cyan-300">
            {data.queueHealth.running} running · {data.queueHealth.queued} queued ·{" "}
            {(data.queueHealth.avgDurationMs / 1000).toFixed(1)}s avg
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Pesapal Revenue</span>
            <CreditCard className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            ${data.kpis.totalRevenueUsd.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            UGX {data.kpis.totalRevenueUgx.toLocaleString()} · {data.kpis.activeBoosts} active boosts
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Moderation &amp; Activity</span>
            <AlertTriangle
              className={`h-4 w-4 ${data.kpis.openAbuseReports > 0 ? "text-rose-400" : "text-emerald-400"}`}
            />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{data.kpis.openAbuseReports}</p>
          <p className="mt-1 text-xs text-slate-400">
            Open reports · {data.kpis.activeListings} listings · {data.kpis.totalUsers} users
          </p>
        </GlassCard>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.25)]"
                  : "border border-slate-800 bg-slate-900/60 text-slate-300 hover:border-cyan-400/30 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
              {tab.key === "moderation" && data.kpis.openAbuseReports > 0 && (
                <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {data.kpis.openAbuseReports}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <GlassCard className="p-5 lg:col-span-2">
            <h2 className="text-base font-semibold text-white">Recent Platform Activity</h2>
            <p className="text-xs text-slate-400">Latest audit events across scans, sign-ins, payments, offers, and moderation.</p>
            <div className="mt-4 space-y-2.5">
              {data.auditLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-1 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill label={log.action} tone="cyan" />
                      <span className="font-mono text-xs text-white">{log.target}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{log.detail}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-400">
                    <div className="font-mono text-slate-300">{log.actorEmail}</div>
                    <div>{new Date(log.ts).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          <div className="space-y-6">
            <GlassCard className="p-5">
              <h2 className="text-base font-semibold text-white">Scan Queue Health</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="font-mono text-2xl font-bold text-cyan-300">{data.queueHealth.running}</div>
                  <div className="text-xs text-slate-400">Running</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="font-mono text-2xl font-bold text-emerald-300">{data.queueHealth.completed}</div>
                  <div className="text-xs text-slate-400">Completed</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="font-mono text-2xl font-bold text-amber-300">{data.queueHealth.queued}</div>
                  <div className="text-xs text-slate-400">Queued</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="font-mono text-2xl font-bold text-rose-300">{data.queueHealth.failed}</div>
                  <div className="text-xs text-slate-400">Failed</div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="text-base font-semibold text-white">Top Categories</h2>
              <div className="mt-4 space-y-2.5">
                {data.categoryBreakdown.slice(0, 6).map((cat) => (
                  <div key={cat.slug} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200">{cat.name}</span>
                      <span className="font-mono text-cyan-300">{cat.sitesCount} sites</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                        style={{
                          width: `${Math.min(100, Math.max(8, (cat.sitesCount / Math.max(1, data.kpis.totalSites)) * 100))}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB: LIVE ACTIVITY */}
      {activeTab === "activity" && (
        <GlassCard className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Complete Audit &amp; Activity Stream</h2>
              <p className="text-xs text-slate-400">Every sign-in, scan, payment, offer, application, and admin mutation.</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filter by action, email, domain..."
                className="bg-transparent text-xs text-white placeholder-slate-500 outline-none"
              />
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Timestamp</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Target</th>
                  <th className="py-2">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/40">
                    <td className="py-2.5 pr-4 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(log.ts).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-cyan-200">{log.actorEmail}</td>
                    <td className="py-2.5 pr-4">
                      <StatusPill label={log.action} tone="violet" />
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-white">{log.target}</td>
                    <td className="py-2.5 text-slate-300">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* TAB: SCANS */}
      {activeTab === "scans" && (
        <GlassCard className="p-5">
          <h2 className="text-base font-semibold text-white">Scan Jobs &amp; Worker Pipeline</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Domain</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Stage</th>
                  <th className="py-2 pr-4">Score</th>
                  <th className="py-2 pr-4">Pages</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.scans.map((scan) => (
                  <tr key={scan.id} className="hover:bg-slate-900/40">
                    <td className="py-2.5 pr-4 font-mono text-white">{scan.domain}</td>
                    <td className="py-2.5 pr-4">
                      <StatusPill
                        label={scan.status}
                        tone={
                          scan.status === "COMPLETED"
                            ? "emerald"
                            : scan.status === "RUNNING"
                              ? "cyan"
                              : scan.status === "FAILED"
                                ? "rose"
                                : "amber"
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">
                      {scan.stage} ({scan.progress}%)
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold text-cyan-300">
                      {scan.overallScore ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">{scan.crawlPages}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">
                      {(scan.durationMs / 1000).toFixed(1)}s
                    </td>
                    <td className="py-2.5 text-slate-400">{new Date(scan.startedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* TAB: SITES & USERS */}
      {activeTab === "sites" && (
        <div className="space-y-6">
          <GlassCard className="p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-white">All Scanned Sites</h2>
              <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={siteQuery}
                  onChange={(e) => setSiteQuery(e.target.value)}
                  placeholder="Search domain or category..."
                  className="bg-transparent text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Domain</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Score</th>
                    <th className="py-2 pr-4">Valuation</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Admin Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredSites.map((site) => (
                    <tr key={site.id} className="hover:bg-slate-900/40">
                      <td className="py-2.5 pr-4">
                        <Link href={`/report/${site.slug}`} className="font-mono text-cyan-300 hover:underline">
                          {site.domain}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-300">{site.categoryName}</td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-white">{site.overallScore}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">
                        ${site.valuation.lowUsd.toLocaleString()}–${site.valuation.highUsd.toLocaleString()}{" "}
                        <span className="text-slate-500">({site.valuation.label})</span>
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex flex-wrap gap-1">
                          <StatusPill
                            label={site.status}
                            tone={site.status === "ACTIVE" ? "emerald" : site.status === "FLAGGED" ? "rose" : "amber"}
                          />
                          <StatusPill
                            label={site.verifiedAt ? "Verified" : "Unverified"}
                            tone={site.verifiedAt ? "cyan" : "neutral"}
                          />
                        </div>
                      </td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void handleSiteUpdate(site.id, {
                                status: site.status === "PAUSED" ? "ACTIVE" : "PAUSED"
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-400/40"
                          >
                            {site.status === "PAUSED" ? (
                              <>
                                <PlayCircle className="h-3 w-3 text-emerald-400" /> Activate
                              </>
                            ) : (
                              <>
                                <PauseCircle className="h-3 w-3 text-amber-400" /> Pause
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleSiteUpdate(site.id, { verified: !site.verifiedAt })
                            }
                            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-cyan-200 hover:border-cyan-400/40"
                          >
                            {site.verifiedAt ? "Revoke Verify" : "Verify"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan-400" />
              <h2 className="text-base font-semibold text-white">Registered Users ({data.users.length})</h2>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Country</th>
                    <th className="py-2 pr-4">Verified Sites</th>
                    <th className="py-2">Response Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 text-white">{u.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-cyan-200">{u.email}</td>
                      <td className="py-2.5 pr-4">
                        <StatusPill label={u.role} tone={u.role === "ADMIN" ? "violet" : "neutral"} />
                      </td>
                      <td className="py-2.5 pr-4 text-slate-300">{u.country}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">{u.verifiedSitesCount}</td>
                      <td className="py-2.5 font-mono text-emerald-300">{u.responseRatePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB: MARKETPLACE */}
      {activeTab === "marketplace" && (
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h2 className="text-base font-semibold text-white">Active Marketplace Listings ({data.listings.length})</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Board</th>
                    <th className="py-2 pr-4">Site</th>
                    <th className="py-2 pr-4">Title</th>
                    <th className="py-2 pr-4">Terms</th>
                    <th className="py-2 pr-4">Activity</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.listings.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-4">
                        <StatusPill
                          label={l.type}
                          tone={l.type === "SALE" ? "emerald" : l.type === "COFOUNDER" ? "violet" : "cyan"}
                        />
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-white">{l.domain}</td>
                      <td className="py-2.5 pr-4 text-slate-200">{l.title}</td>
                      <td className="py-2.5 pr-4 font-mono text-cyan-200">
                        {l.askingPriceUsd
                          ? `$${l.askingPriceUsd.toLocaleString()}`
                          : l.equityRange || l.payRange || "—"}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-300">
                        {l.type === "SALE"
                          ? `${l.offersCount} offers (${l.dealStage ?? "Listed"})`
                          : `${l.applicationsCount} applicants`}
                      </td>
                      <td className="py-2.5">
                        <StatusPill label={l.status} tone={l.status === "ACTIVE" ? "emerald" : "amber"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-white">Purchase Offers ({data.offers.length})</h3>
              <div className="mt-3 space-y-2.5">
                {data.offers.map((o) => (
                  <div key={o.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-cyan-300">{o.domain}</span>
                      <StatusPill label={o.status} tone="amber" />
                    </div>
                    <p className="mt-1 font-mono text-base font-bold text-white">
                      ${o.amountUsd.toLocaleString()}
                    </p>
                    <p className="mt-1 text-slate-400">Buyer: {o.buyerEmail}</p>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-white">Applicant Pipeline ({data.applications.length})</h3>
              <div className="mt-3 space-y-2.5">
                {data.applications.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-cyan-300">{a.domain}</span>
                      <StatusPill label={a.status} tone="violet" />
                    </div>
                    <p className="mt-1 font-medium text-white">{a.roleTitle}</p>
                    <p className="mt-1 text-slate-400">
                      {a.applicantEmail} · Fit Score {a.fitScore}/5
                    </p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB: MODERATION */}
      {activeTab === "moderation" && (
        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-rose-400" />
            <h2 className="text-base font-semibold text-white">Moderation Queue &amp; Abuse Reports</h2>
          </div>
          <div className="mt-4 space-y-3">
            {data.abuseReports.map((report) => (
              <div
                key={report.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:flex-row md:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill
                      label={report.status}
                      tone={
                        report.status === "OPEN"
                          ? "rose"
                          : report.status === "REVIEWING"
                            ? "amber"
                            : "emerald"
                      }
                    />
                    <StatusPill label={report.targetType.toUpperCase()} tone="neutral" />
                    <span className="font-mono text-sm font-semibold text-white">{report.targetLabel}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-300">{report.reason}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Reported by {report.reporterEmail} · {new Date(report.createdAt).toLocaleString()}
                  </p>
                  {report.resolution && (
                    <p className="mt-1 text-xs text-emerald-300">Resolution: {report.resolution}</p>
                  )}
                </div>

                {(report.status === "OPEN" || report.status === "REVIEWING") && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleModeration(report.id, "pause_target")}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                    >
                      Pause Target &amp; Boosts
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleModeration(report.id, "resolve")}
                      className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleModeration(report.id, "dismiss")}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* TAB: REVENUE & BOOSTS */}
      {activeTab === "revenue" && (
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h2 className="text-base font-semibold text-white">Pesapal Payments Ledger</h2>
            <p className="text-xs text-slate-400">
              Platform fees &amp; boosts only (no user escrow funds held).
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">User</th>
                    <th className="py-2 pr-4">Purpose</th>
                    <th className="py-2 pr-4">Amount (USD)</th>
                    <th className="py-2 pr-4">Local Equivalent</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-mono text-cyan-300">{p.merchantReference}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">{p.userEmail}</td>
                      <td className="py-2.5 pr-4 text-white">{p.purpose}</td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-emerald-300">
                        ${p.amountUsd.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-400">
                        {p.localCurrency} {p.localAmount.toLocaleString()}
                      </td>
                      <td className="py-2.5">
                        <StatusPill label={p.status} tone={p.status === "COMPLETED" ? "emerald" : "amber"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="text-base font-semibold text-white">Boost Tier Editor (Live — No Deploy Needed)</h2>
            <p className="text-xs text-slate-400">
              Adjust duration days and rotation weights for Featured boost slots ($3–$200).
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.boostTiers.map((tier) => (
                <div key={tier.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{tier.name}</span>
                    <span className="font-mono text-cyan-300">
                      ${tier.minUsd}–${tier.maxUsd}
                    </span>
                  </div>
                  <p className="text-slate-400">{tier.placements}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] text-slate-400">Duration (days)</span>
                      <input
                        type="number"
                        defaultValue={tier.durationDays}
                        onBlur={(e) =>
                          void handleUpdateTier({
                            ...tier,
                            durationDays: Math.max(1, Number(e.target.value) || tier.durationDays)
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-400">Rotation Weight</span>
                      <input
                        type="number"
                        defaultValue={tier.rotationWeight}
                        onBlur={(e) =>
                          void handleUpdateTier({
                            ...tier,
                            rotationWeight: Math.max(1, Number(e.target.value) || tier.rotationWeight)
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-white"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB: CATEGORIES & FLAGS */}
      {activeTab === "config" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <GlassCard className="p-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-400" />
              <h2 className="text-base font-semibold text-white">Feature Flags</h2>
            </div>
            <div className="mt-4 space-y-3">
              {data.featureFlags.map((flag) => (
                <div
                  key={flag.key}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{flag.label}</div>
                    <div className="text-xs text-slate-400">{flag.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleFlag(flag.key, !flag.enabled)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      flag.enabled
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    }`}
                  >
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="text-base font-semibold text-white">Category Manager ({data.categoryBreakdown.length})</h2>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Add new category (e.g. Climate Tech)"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
              />
              <button
                type="button"
                onClick={() => void handleAddCategory()}
                className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Add
              </button>
            </div>
            <div className="mt-4 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1">
              {data.categoryBreakdown.map((cat) => (
                <div
                  key={cat.slug}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs"
                >
                  <span className={cat.isActive ? "text-white" : "text-slate-500 line-through"}>
                    {cat.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleCategory(cat.slug, !cat.isActive)}
                    className="text-[11px] text-cyan-300 hover:underline"
                  >
                    {cat.isActive ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-2.5 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Signed in as <strong className="font-mono text-slate-200">{data.admin.email}</strong>
        </span>
        <span>All admin mutations write immutable entries to AuditLog.</span>
      </div>
    </div>
  );
}
