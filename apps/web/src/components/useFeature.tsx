"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

export interface FeatureView {
  key: string;
  enabled: boolean;
  reason?: string;
  mode: "OFF" | "ON" | "ADMINS_ONLY" | "ALLOWLIST";
  comingSoon: boolean;
  label: string;
  description: string;
}

export function useFeature(key: string) {
  const [feature, setFeature] = useState<FeatureView | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/features", { cache: "no-store" });
      if (!response.ok) return;
      const payload = await response.json() as { flags?: Record<string, FeatureView> };
      setFeature(payload.flags?.[key] ?? null);
    } catch {
      // Keep the latest known decision during a brief network interruption.
    } finally {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    let active = true;
    const run = () => { if (active) void refresh(); };
    run();
    const timer = window.setInterval(run, 2500);
    window.addEventListener("focus", run);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", run); };
  }, [refresh]);

  return { feature, enabled: feature?.enabled ?? false, loading, refresh };
}

export function FeatureGate({ flag, children, fallback = null }: { flag: string; children: ReactNode; fallback?: ReactNode }) {
  const { feature, enabled, loading } = useFeature(flag);
  if (enabled) return <>{children}</>;
  if (loading || !feature?.comingSoon) return <>{fallback}</>;
  return <ComingSoonCard feature={feature} />;
}

function ComingSoonCard({ feature }: { feature: FeatureView }) {
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  async function notify() {
    const response = await fetch("/api/features/interest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: feature.key }) });
    if (response.status === 401) { setMessage("Sign in to be notified."); return; }
    if (response.ok) { setSaved(true); setMessage("You are on the interest list."); }
    else setMessage("Interest could not be saved right now.");
  }
  return <div className="rounded-2xl border border-violet-400/20 bg-violet-500/5 p-4"><span className="text-[10px] font-semibold uppercase tracking-wider text-violet-200">Coming soon</span><h3 className="mt-1 text-sm font-semibold text-white">{feature.label}</h3><p className="mt-1 text-xs text-slate-400">{feature.description}</p><button type="button" disabled={saved} onClick={() => void notify()} className="mt-3 rounded-lg border border-violet-300/30 px-3 py-1.5 text-xs text-violet-100 disabled:opacity-60">{saved ? "Interest saved" : "Notify me"}</button>{message && <p role="status" className="mt-2 text-xs text-slate-300">{message}</p>}</div>;
}
