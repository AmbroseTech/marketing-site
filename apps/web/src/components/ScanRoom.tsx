"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Circle, Loader2, Radar, Square } from "lucide-react";
import { SCAN_STAGES, parseStoredScanEvent, type ScanEvent, type ScanStage, type StoredScanEvent } from "@proofbase/scanner/scan-events";

const stageLabels: Record<ScanStage, string> = {
  fetching: "Fetching page",
  rendering: "Browser rendering",
  crawling: "Crawling links",
  performance: "Performance checks",
  seo: "SEO checks",
  accessibility: "Accessibility checks",
  security: "Passive security checks",
  content: "Content checks",
  classification: "Category classification",
  valuation: "Estimated valuation"
};

const etaWeights: Record<ScanStage, number> = {
  fetching: 8, rendering: 0, crawling: 0, performance: 2, seo: 2, accessibility: 2,
  security: 2, content: 1, classification: 1, valuation: 1
};

type StageState = "pending" | "active" | "completed" | "skipped" | "failed";

function describeEvent(event: ScanEvent): string | null {
  if (event.type === "log") return event.message;
  if (event.type === "stage_started") return `${stageLabels[event.stage]} started`;
  if (event.type === "stage_done") return event.status === "skipped" ? `${stageLabels[event.stage]} skipped: ${event.reason ?? "not configured"}` : `${stageLabels[event.stage]} ${event.status}`;
  if (event.type === "metric") return `${event.name.replaceAll("_", " ")}: ${event.value.toLocaleString()} ${event.unit}`;
  if (event.type === "screenshot") return `${event.viewport}px screenshot ${event.status}: ${event.reason ?? ""}`;
  if (event.type === "finding") return `Finding: ${event.finding.title}`;
  if (event.type === "scan_done") return event.status === "completed" ? "Scan complete. Preparing the report…" : `Scan ${event.status}: ${event.error ?? ""}`;
  return null;
}

export function ScanRoom({ scanId }: { scanId: string }) {
  const router = useRouter();
  const [events, setEvents] = useState<StoredScanEvent[]>([]);
  const [stageStates, setStageStates] = useState<Partial<Record<ScanStage, StageState>>>({});
  const [activeStage, setActiveStage] = useState<ScanStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [terminalStatus, setTerminalStatus] = useState<"completed" | "failed" | "cancelled" | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const latestMetrics = useMemo(() => {
    const metrics = new Map<string, number>();
    for (const { event } of events) if (event.type === "metric") metrics.set(event.name, event.value);
    return metrics;
  }, [events]);

  useEffect(() => {
    if (!/^[A-Za-z0-9_-]{20,40}$/.test(scanId)) {
      setError("This scan link is invalid or has expired.");
      return;
    }
    const source = new EventSource(`/api/scans/${scanId}/events`);
    source.onmessage = (message) => {
      let stored: StoredScanEvent | null = null;
      try { stored = parseStoredScanEvent(JSON.parse(message.data)); } catch { /* ignore malformed stream frames */ }
      if (!stored) return;
      setEvents((current) => current.some((item) => item.id === stored!.id) ? current : [...current, stored!]);
      const event = stored.event;
      if (event.type === "stage_started") {
        setActiveStage(event.stage);
        setStageStates((current) => ({ ...current, [event.stage]: "active" }));
      } else if (event.type === "stage_done") {
        setStageStates((current) => ({ ...current, [event.stage]: event.status }));
        setActiveStage((current) => current === event.stage ? null : current);
      } else if (event.type === "scan_done") {
        setTerminalStatus(event.status);
        source.close();
        if (event.status === "completed") {
          void fetch(`/api/scans/${scanId}/complete`, { method: "POST" })
            .then(async (response) => {
              const data = (await response.json()) as { site?: { slug: string }; error?: string };
              if (response.ok && data.site?.slug) router.replace(`/report/${data.site.slug}`);
              else setError(data.error ?? "The scan finished, but its report could not be saved.");
            })
            .catch(() => setError("The scan finished, but the report could not be loaded."));
        } else {
          setError(event.error ?? `The scan ${event.status}.`);
          void fetch(`/api/scans/${scanId}/complete`, { method: "POST" }).catch(() => undefined);
        }
      }
    };
    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED && !terminalStatus) setError("The private scan stream ended. Refresh this page to reconnect while the scan is still available.");
    };
    return () => source.close();
  }, [router, scanId]);

  const currentIndex = activeStage ? SCAN_STAGES.indexOf(activeStage) : 0;
  const remainingSeconds = activeStage
    ? SCAN_STAGES.slice(currentIndex).reduce((sum, stage) => sum + etaWeights[stage], 0)
    : 0;
  const logItems = events.flatMap((stored) => {
    const text = describeEvent(stored.event);
    return text ? [{ id: stored.id, text, level: stored.event.type === "log" ? stored.event.level : "info" }] : [];
  });
  const findings = events.flatMap((stored) => stored.event.type === "finding" ? [{ ...stored.event.finding, id: stored.id }] : []);
  const screenshots = events.filter((stored) => stored.event.type === "screenshot").map((stored) => stored.event as Extract<ScanEvent, { type: "screenshot" }>);

  async function cancelScan() {
    setCancelling(true);
    try {
      const response = await fetch(`/api/scans/${scanId}/cancel`, { method: "POST" });
      if (!response.ok) setError("We could not reach the worker to cancel this scan.");
    } catch {
      setError("We could not reach the worker to cancel this scan.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-16 pt-10 text-slate-100 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Proofbase analysis room</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Your site scan</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">Watch the checks as they happen. This page can reconnect to the worker’s retained event log while it remains available.</p>
        </div>
        {!terminalStatus && <button type="button" onClick={cancelScan} disabled={cancelling} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-400/40 px-4 text-sm text-rose-200 hover:bg-rose-400/10 disabled:opacity-50">
          {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-3.5 w-3.5" />} Cancel scan
        </button>}
      </header>

      {error && <div role="alert" className="mb-6 rounded-xl border border-rose-400/40 bg-rose-950/30 p-4 text-sm text-rose-100"><AlertTriangle className="mr-2 inline h-4 w-4" />{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,.75fr)]">
        <section className="rounded-2xl border border-cyan-400/20 bg-slate-950/75 p-5 shadow-[0_0_40px_rgba(34,211,238,.06)] sm:p-6" aria-label="Scan progress">
          <div className="flex items-center gap-3">
            <div className="rounded-full border border-cyan-300/30 bg-cyan-300/10 p-3"><Radar className="h-5 w-5 text-cyan-200" /></div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{activeStage ? stageLabels[activeStage] : terminalStatus === "completed" ? "Scan complete" : terminalStatus ? `Scan ${terminalStatus}` : "Connecting to scan worker…"}</p>
              <p className="mt-1 text-xs text-slate-400">{activeStage ? `Estimated time remaining: about ${remainingSeconds} seconds` : "Time varies with the website response."}</p>
            </div>
            {!terminalStatus && <Loader2 className="h-5 w-5 animate-spin text-cyan-300" aria-label="Scan running" />}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SCAN_STAGES.map((stage) => {
              const state = stageStates[stage] ?? "pending";
              return <div key={stage} className={`flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-2 text-xs ${state === "active" ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-100" : state === "completed" ? "border-emerald-400/25 text-emerald-100" : state === "skipped" ? "border-amber-400/20 text-amber-100" : "border-slate-700/70 text-slate-500"}`}>
                {state === "active" ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" /> : state === "completed" ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Circle className="h-3.5 w-3.5 shrink-0" />}
                <span>{stageLabels[stage]}</span>
              </div>;
            })}
          </div>
          <h2 className="mb-3 mt-7 text-sm font-semibold text-slate-200">Live activity</h2>
          <div className="max-h-80 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-black/40 p-3 font-mono text-xs" aria-live="polite" aria-label="Live scan log">
            {logItems.length === 0 ? <p className="text-slate-500">Waiting for the worker…</p> : logItems.map((item) => <p key={item.id} className={item.level === "warning" ? "text-amber-200" : item.level === "success" ? "text-emerald-200" : "text-slate-300"}><span className="mr-2 text-cyan-500">›</span>{item.text}</p>)}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-violet-400/20 bg-slate-950/75 p-5" aria-label="Scan counters">
            <h2 className="text-sm font-semibold">What we have measured</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              {[
                ["Pages fetched", latestMetrics.get("pages_crawled") ?? 0], ["Links checked", latestMetrics.get("links_checked") ?? 0],
                ["Scripts found", latestMetrics.get("scripts_found") ?? 0], ["Requests", latestMetrics.get("requests_found") ?? 0],
                ["Page weight", `${((latestMetrics.get("page_weight_bytes") ?? 0) / 1024).toFixed(1)} KB`], ["Response time", `${latestMetrics.get("response_time_ms") ?? 0} ms`]
              ].map(([label, value]) => <div key={label} className="rounded-lg border border-slate-800 bg-slate-900/50 p-3"><dt className="text-[11px] text-slate-400">{label}</dt><dd className="mt-1 font-mono text-lg text-cyan-100">{value}</dd></div>)}
            </dl>
          </section>
          <section className="rounded-2xl border border-slate-800 bg-slate-950/75 p-5" aria-label="Screenshots">
            <h2 className="text-sm font-semibold">Viewport captures</h2>
            <div className="mt-3 space-y-3">{screenshots.length ? screenshots.map((shot) => <div key={shot.viewport} className="rounded-lg bg-slate-900/60 p-3 text-xs text-slate-300"><p><span className="font-mono text-cyan-200">{shot.viewport}px</span> · {shot.status === "unavailable" ? shot.reason : "Captured and stored"}</p>{shot.imageUrl && <div className="relative mt-2 overflow-hidden rounded-lg border border-slate-700"><img src={shot.imageUrl} alt={`Rendered website at ${shot.viewport} pixel viewport`} className="block h-auto w-full" loading="lazy"/><svg viewBox={`0 0 ${shot.viewport} 800`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" role="img" aria-label={`${shot.highlights?.length ?? 0} visual issue callouts`}>{shot.highlights?.map((item, index) => <g key={`${index}-${item.label}`}><rect x={item.x} y={item.y} width={item.width} height={item.height} fill="rgba(251,191,36,.14)" stroke="#fbbf24" strokeWidth="2"/><circle cx={Math.max(10, item.x + 9)} cy={Math.max(10, item.y + 9)} r="9" fill="#fbbf24"/><text x={Math.max(10, item.x + 9)} y={Math.max(10, item.y + 12)} textAnchor="middle" fill="#111827" fontSize="9" fontWeight="700">{index + 1}</text><title>{item.label}</title></g>)}</svg></div>}</div>) : <p className="text-xs leading-5 text-slate-400">Viewport screenshots will appear after the browser pass finishes loading the page.</p>}</div>
          </section>
        </aside>
      </div>

      <section className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/75 p-5" aria-label="Live findings">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Findings as they arrive</h2><span className="text-xs text-slate-400">{findings.length} finding{findings.length === 1 ? "" : "s"}</span></div>
        {findings.length === 0 ? <p className="mt-3 text-sm text-slate-400">No findings reported yet.</p> : <ul className="mt-4 grid gap-3 md:grid-cols-2">{findings.map((finding) => <li key={finding.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-medium">{finding.title}</h3><span className="rounded-full border border-amber-400/30 px-2 py-1 text-[10px] uppercase text-amber-100">{finding.severity}</span></div><p className="mt-2 text-xs leading-5 text-slate-300">{finding.explanation}</p><p className="mt-2 text-xs text-cyan-100">Fix: {finding.fix}</p></li>)}</ul>}
      </section>
      <p className="mt-5 text-center text-xs leading-5 text-slate-500">This unverified-site scan uses passive HTTP and browser rendering only. It does not crawl multiple pages or run active security tests.</p>
    </main>
  );
}
