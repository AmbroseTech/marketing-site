"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { StoredScanEvent } from "@proofbase/scanner/scan-events";
import { describeReplayEvent, REPLAY_DURATION_MS, replayCursorAt } from "@/lib/replay-view";

export function ScanReplayPlayer({ events }: { events: StoredScanEvent[] }) {
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!playing || !events.length || startedAt === null) return;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setCursor(replayCursorAt(elapsed, events.length));
      if (elapsed >= REPLAY_DURATION_MS) setPlaying(false);
    }, 100);
    return () => window.clearInterval(timer);
  }, [events.length, playing, startedAt]);

  function startReplay() {
    const nextCursor = cursor >= events.length ? 0 : cursor;
    if (cursor >= events.length) setCursor(0);
    const elapsedOffset = events.length ? (nextCursor / events.length) * REPLAY_DURATION_MS : 0;
    setStartedAt(Date.now() - elapsedOffset);
    setPlaying(true);
  }

  const visible = events.slice(0, cursor);
  const progress = events.length ? Math.round((cursor / events.length) * 100) : 0;
  const hasTerminalEvent = events.some((entry) => entry.event.type === "scan_done");
  const currentScreenshot = [...visible].reverse().find((entry) => entry.event.type === "screenshot" && entry.event.imageUrl)?.event;

  return (
    <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/70 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Scan replay</h2>
          <p className="mt-1 text-xs text-slate-400">Stored actions, findings, and measurements · about 20 seconds</p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={!events.length} onClick={playing ? () => setPlaying(false) : startReplay} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-300/30 px-3 text-xs font-medium text-cyan-100 hover:bg-cyan-300/10 disabled:opacity-50">
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}{playing ? "Pause" : cursor ? "Resume" : "Play replay"}
          </button>
          <button type="button" disabled={!events.length} onClick={() => { setPlaying(false); setCursor(0); setStartedAt(null); }} aria-label="Restart replay" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-700 px-3 text-slate-300 hover:bg-slate-800 disabled:opacity-50"><RotateCcw className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-label="Replay progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>
      {events.length ? <p className="mt-2 text-right text-[11px] text-slate-500">{cursor} of {events.length} events</p> : <p className="mt-4 text-sm text-slate-300">No stored scan-event history is available for this site yet.</p>}
      {events.length > 0 && !hasTerminalEvent && <p className="mt-2 text-xs text-amber-200">This replay is partial because the scan did not store a completion event.</p>}
      {visible.length > 0 && <ol className="mt-4 max-h-72 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-black/30 p-3 font-mono text-xs" aria-live="polite" aria-label="Scan replay events">
        {visible.slice(-16).map((entry) => <li key={entry.id} className="flex gap-2 text-slate-300"><span className="shrink-0 text-cyan-400">{new Date(entry.emittedAt).toLocaleTimeString()}</span><span>{describeReplayEvent(entry.event)}</span></li>)}
      </ol>}
      {currentScreenshot?.type === "screenshot" && currentScreenshot.imageUrl && <figure className="mt-4"><figcaption className="mb-2 text-xs text-slate-400">Replay viewport: {currentScreenshot.viewport}px</figcaption><div className="relative mx-auto max-h-[32rem] max-w-sm overflow-hidden rounded-xl border border-slate-700"><img src={currentScreenshot.imageUrl} alt={`Scan replay at ${currentScreenshot.viewport} pixel viewport`} className="block h-auto w-full" loading="lazy"/><svg viewBox={`0 0 ${currentScreenshot.viewport} 800`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">{currentScreenshot.highlights?.map((item, index) => <g key={`${index}-${item.label}`}><rect x={item.x} y={item.y} width={item.width} height={item.height} fill="rgba(251,191,36,.14)" stroke="#fbbf24" strokeWidth="2"/><circle cx={Math.max(10, item.x + 9)} cy={Math.max(10, item.y + 9)} r="9" fill="#fbbf24"/><text x={Math.max(10, item.x + 9)} y={Math.max(10, item.y + 12)} textAnchor="middle" fill="#111827" fontSize="9" fontWeight="700">{index + 1}</text></g>)}</svg></div></figure>}
      <p className="mt-3 text-[11px] text-slate-500">Replay shows the checks and screenshots saved during the scan. Images are stored separately from the event history.</p>
    </div>
  );
}
