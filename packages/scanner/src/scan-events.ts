export const SCAN_STAGES = [
  "fetching",
  "rendering",
  "crawling",
  "performance",
  "seo",
  "accessibility",
  "security",
  "content",
  "classification",
  "valuation"
] as const;

export type ScanStage = (typeof SCAN_STAGES)[number];
export interface FirstImpressionAssessment {
  score: number;
  purposeClear: boolean;
  singleClearCallToAction: boolean;
  trustSignalsVisible: boolean;
  textReadable: boolean;
}
export type ScanEvent =
  | { type: "stage_started"; stage: ScanStage; estimatedSeconds?: number }
  | { type: "log"; stage: ScanStage; message: string; level: "info" | "success" | "warning" }
  | {
      type: "screenshot";
      viewport: 360 | 768 | 1440;
      status: "captured" | "unavailable";
      reason?: string;
      imageUrl?: string;
      /** Transient JPEG payload; the web stream proxy stores this in object storage and removes it before replay persistence. */
      imageData?: string;
      highlights?: Array<{ x: number; y: number; width: number; height: number; label: string }>;
      firstImpression?: FirstImpressionAssessment;
    }
  | { type: "finding"; stage: ScanStage; finding: ScanEventFinding }
  | {
      type: "metric";
      name: "pages_crawled" | "links_checked" | "scripts_found" | "requests_found" | "page_weight_bytes" | "response_time_ms";
      value: number;
      unit: "count" | "bytes" | "milliseconds";
    }
  | { type: "stage_done"; stage: ScanStage; status: "completed" | "skipped" | "failed"; reason?: string; durationMs?: number }
  | { type: "scan_done"; status: "completed" | "failed" | "cancelled"; reportSlug?: string; overallScore?: number; error?: string };

export interface ScanEventFinding {
  module: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  title: string;
  explanation: string;
  fix: string;
  evidence?: unknown;
}

export interface StoredScanEvent {
  id: number;
  emittedAt: string;
  event: ScanEvent;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isStage = (value: unknown): value is ScanStage =>
  typeof value === "string" && SCAN_STAGES.includes(value as ScanStage);

/** Runtime validator shared by the worker, SSE route, and browser client. */
export function parseScanEvent(value: unknown): ScanEvent | null {
  if (!isRecord(value) || typeof value.type !== "string") return null;
  if (value.type === "stage_started" && isStage(value.stage)) {
    return { type: value.type, stage: value.stage, ...(typeof value.estimatedSeconds === "number" ? { estimatedSeconds: value.estimatedSeconds } : {}) };
  }
  if (value.type === "log" && isStage(value.stage) && typeof value.message === "string" && ["info", "success", "warning"].includes(String(value.level))) {
    return { type: value.type, stage: value.stage, message: value.message, level: value.level as "info" | "success" | "warning" };
  }
  if (value.type === "screenshot" && [360, 768, 1440].includes(Number(value.viewport)) && ["captured", "unavailable"].includes(String(value.status))) {
    if (typeof value.imageUrl === "string" && !value.imageUrl.startsWith("/") && !/^https:\/\//i.test(value.imageUrl)) return null;
    if (typeof value.imageUrl === "string" && value.imageUrl.startsWith("//")) return null;
    if (typeof value.imageData === "string" && (value.imageData.length > 1_500_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value.imageData))) return null;
    if (value.firstImpression !== undefined) {
      const assessment = value.firstImpression;
      if (!isRecord(assessment) || !Number.isFinite(assessment.score) || Number(assessment.score) < 0 || Number(assessment.score) > 100 ||
        typeof assessment.purposeClear !== "boolean" || typeof assessment.singleClearCallToAction !== "boolean" ||
        typeof assessment.trustSignalsVisible !== "boolean" || typeof assessment.textReadable !== "boolean") return null;
    }
    return {
      type: value.type,
      viewport: value.viewport as 360 | 768 | 1440,
      status: value.status as "captured" | "unavailable",
      ...(typeof value.reason === "string" ? { reason: value.reason } : {}),
      ...(typeof value.imageUrl === "string" ? { imageUrl: value.imageUrl } : {}),
      ...(typeof value.imageData === "string" ? { imageData: value.imageData } : {}),
      ...(Array.isArray(value.highlights) ? { highlights: value.highlights as Array<{ x: number; y: number; width: number; height: number; label: string }> } : {}),
      ...(isRecord(value.firstImpression) ? { firstImpression: value.firstImpression as unknown as FirstImpressionAssessment } : {})
    };
  }
  if (value.type === "finding" && isStage(value.stage) && isRecord(value.finding)) {
    const f = value.finding;
    const severities = ["critical", "high", "medium", "low", "info"];
    if (typeof f.module === "string" && typeof f.title === "string" && typeof f.explanation === "string" && typeof f.fix === "string" && severities.includes(String(f.severity))) {
      return { type: value.type, stage: value.stage, finding: f as unknown as ScanEventFinding };
    }
  }
  if (value.type === "metric" && ["pages_crawled", "links_checked", "scripts_found", "requests_found", "page_weight_bytes", "response_time_ms"].includes(String(value.name)) && typeof value.value === "number" && Number.isFinite(value.value) && ["count", "bytes", "milliseconds"].includes(String(value.unit))) {
    return { type: value.type, name: value.name as Extract<ScanEvent, { type: "metric" }>['name'], value: value.value, unit: value.unit as "count" | "bytes" | "milliseconds" };
  }
  if (value.type === "stage_done" && isStage(value.stage) && ["completed", "skipped", "failed"].includes(String(value.status))) {
    return { type: value.type, stage: value.stage, status: value.status as "completed" | "skipped" | "failed", ...(typeof value.reason === "string" ? { reason: value.reason } : {}), ...(typeof value.durationMs === "number" ? { durationMs: value.durationMs } : {}) };
  }
  if (value.type === "scan_done" && ["completed", "failed", "cancelled"].includes(String(value.status))) {
    return { type: value.type, status: value.status as "completed" | "failed" | "cancelled", ...(typeof value.reportSlug === "string" ? { reportSlug: value.reportSlug } : {}), ...(typeof value.overallScore === "number" ? { overallScore: value.overallScore } : {}), ...(typeof value.error === "string" ? { error: value.error } : {}) };
  }
  return null;
}

export function parseStoredScanEvent(value: unknown): StoredScanEvent | null {
  if (!isRecord(value) || typeof value.id !== "number" || typeof value.emittedAt !== "string") return null;
  const event = parseScanEvent(value.event);
  return event ? { id: value.id, emittedAt: value.emittedAt, event } : null;
}
