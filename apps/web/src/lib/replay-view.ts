import type { ScanEvent } from "@proofbase/scanner/scan-events";

export const REPLAY_DURATION_MS = 20_000;

export function describeReplayEvent(event: ScanEvent): string {
  switch (event.type) {
    case "stage_started": return `${event.stage.replaceAll("_", " ")} started`;
    case "stage_done": return `${event.stage.replaceAll("_", " ")} ${event.status}${event.reason ? ` · ${event.reason}` : ""}`;
    case "log": return event.message;
    case "screenshot": return `${event.viewport}px screenshot ${event.status}${event.reason ? ` · ${event.reason}` : ""}`;
    case "finding": return `${event.finding.severity.toUpperCase()} · ${event.finding.title}`;
    case "metric": return `Measured ${event.name.replaceAll("_", " ")}: ${event.value.toLocaleString()} ${event.unit}`;
    case "scan_done": return event.status === "completed" ? "Scan completed" : `Scan ${event.status}${event.error ? ` · ${event.error}` : ""}`;
  }
}

export function replayCursorAt(elapsedMs: number, eventCount: number, targetDurationMs = REPLAY_DURATION_MS): number {
  if (!Number.isFinite(eventCount) || eventCount <= 0 || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return Math.min(Math.floor(eventCount), Math.floor(Math.min(elapsedMs / targetDurationMs, 1) * eventCount));
}
