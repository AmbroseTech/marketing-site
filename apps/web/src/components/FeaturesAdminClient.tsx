"use client";

import { useCallback, useEffect, useState } from "react";

type Mode = "OFF" | "ON" | "ADMINS_ONLY" | "ALLOWLIST";
interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  mode: Mode;
  allowlistEmails: string[];
  comingSoon: boolean;
  updatedBy: string;
  updatedAt: string;
  effectiveForAdmin: boolean;
  dependencies: string[];
  interestCount: number;
}
interface HistoryItem { id: string; actorEmail: string; action: string; target: string; detail: string; ts: string; }

export function FeaturesAdminClient() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [allowlists, setAllowlists] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"flags" | "history">("flags");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/flags", { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 403 ? "Admin access required." : "Could not load feature flags.");
      const data = await response.json() as { flags: FeatureFlag[]; history: HistoryItem[] };
      setFlags(data.flags);
      setHistory(data.history);
      setAllowlists(Object.fromEntries(data.flags.map((flag) => [flag.key, flag.allowlistEmails.join(", ")])));
      setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load feature flags."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function save(flag: FeatureFlag, update: { mode?: Mode; allowlistEmails?: string[]; comingSoon?: boolean }) {
    const nextMode = update.mode ?? flag.mode;
    const changingAvailability = (flag.mode === "OFF") !== (nextMode === "OFF");
    if (changingAvailability && !window.confirm(`${nextMode === "OFF" ? "Turn off" : "Turn on"} ${flag.label}? This change applies to all users in this mode.${flag.key === "chat" && nextMode === "OFF" ? " Chat-dependent features will also be turned off." : ""}`)) return;
    const response = await fetch("/api/admin/flags", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: flag.key, ...update }) });
    if (!response.ok) {
      const data = await response.json().catch(() => ({})) as { error?: string };
      setError(data.error ?? "Feature flag could not be saved.");
      return;
    }
    await refresh();
  }

  function parentUnavailable(flag: FeatureFlag): string | null {
    for (const key of flag.dependencies) {
      const dependency = flags.find((candidate) => candidate.key === key);
      if (!dependency || dependency.mode === "OFF" || !dependency.effectiveForAdmin) return key;
    }
    return null;
  }

  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <header><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Administration</p><h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Feature switches</h1><p className="mt-2 max-w-3xl text-sm text-slate-400">Hide or expose feature areas without deleting their data. Chat, attachments, voice notes, calls, and push start off.</p></header>
    <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100">Changes are audited and visible to open sessions through 2.5-second polling. This repository's preview store is process-local; cross-server cache and Redis pub/sub require the production persistence layer, which is not connected yet.</div>
    {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
    <div className="flex gap-2 border-b border-slate-800" role="tablist" aria-label="Feature administration views"><button role="tab" aria-selected={tab === "flags"} onClick={() => setTab("flags")} className={`px-4 py-2 text-sm ${tab === "flags" ? "border-b-2 border-cyan-300 text-white" : "text-slate-400"}`}>Flags</button><button role="tab" aria-selected={tab === "history"} onClick={() => setTab("history")} className={`px-4 py-2 text-sm ${tab === "history" ? "border-b-2 border-cyan-300 text-white" : "text-slate-400"}`}>Change history</button></div>
    {loading ? <p className="text-sm text-slate-400">Loading feature settings…</p> : tab === "flags" ? <div className="space-y-4">{flags.map((flag) => { const blockedBy = parentUnavailable(flag); return <section key={flag.key} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-white">{flag.label}</h2>{flag.mode === "ADMINS_ONLY" && <span className="rounded-full border border-violet-400/30 bg-violet-500/10 px-2 py-1 text-[10px] text-violet-200">Preview as admin</span>}{flag.comingSoon && <span className="rounded-full border border-cyan-400/30 px-2 py-1 text-[10px] text-cyan-200">Coming soon</span>}</div><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">{flag.description}</p>
          {flag.dependencies.length > 0 && <p className={`mt-2 text-xs ${blockedBy ? "text-amber-200" : "text-slate-500"}`}>{blockedBy ? `Cannot enable yet: ${blockedBy} must be available first.` : `Depends on: ${flag.dependencies.join(", ")}.`}</p>}
          <p className="mt-2 text-[11px] text-slate-500">Last changed by {flag.updatedBy} · {new Date(flag.updatedAt).toLocaleString()} · {flag.interestCount} interested user(s)</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor={`mode-${flag.key}`}>Mode</label>
          <select id={`mode-${flag.key}`} value={flag.mode} onChange={(event) => void save(flag, { mode: event.target.value as Mode })} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white">
            <option value="OFF">Off</option><option value="ON" disabled={Boolean(blockedBy)}>On for everyone</option><option value="ADMINS_ONLY" disabled={Boolean(blockedBy)}>Admins only</option><option value="ALLOWLIST" disabled={Boolean(blockedBy)}>Allowlist</option>
          </select>
        </div>
      </div>
      {flag.mode === "ALLOWLIST" && <div className="mt-4 flex flex-col gap-2 sm:flex-row"><label className="sr-only" htmlFor={`allow-${flag.key}`}>Allowlisted email addresses</label><input id={`allow-${flag.key}`} value={allowlists[flag.key] ?? ""} onChange={(event) => setAllowlists((current) => ({ ...current, [flag.key]: event.target.value }))} placeholder="founder@example.com, tester@example.com" className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"/><button type="button" onClick={() => void save(flag, { allowlistEmails: (allowlists[flag.key] ?? "").split(",").map((value) => value.trim()).filter(Boolean) })} className="rounded-lg border border-cyan-400/30 px-3 py-2 text-xs text-cyan-100">Save allowlist</button></div>}
      <label className="mt-4 inline-flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={flag.comingSoon} onChange={(event) => void save(flag, { comingSoon: event.target.checked })} className="accent-cyan-400"/>Show a Coming soon teaser when hidden</label>
    </section>; })}</div> : <div className="space-y-3">{history.length ? history.map((item) => <article key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"><div className="flex flex-wrap justify-between gap-2"><span className="text-xs font-semibold text-white">{item.target} · {item.action}</span><time className="text-[11px] text-slate-500">{new Date(item.ts).toLocaleString()}</time></div><p className="mt-1 text-xs text-slate-300">{item.detail}</p><p className="mt-1 text-[11px] text-slate-500">Changed by {item.actorEmail}</p></article>) : <p className="rounded-xl border border-slate-800 p-4 text-sm text-slate-400">No flag changes have been recorded.</p>}</div>}
  </main>;
}
