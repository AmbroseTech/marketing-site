import { describe, expect, it } from "vitest";
import { parseScanEvent, parseStoredScanEvent } from "./scan-events.js";

describe("scan event contract", () => {
  it("accepts each core event shape and stored envelope", () => {
    expect(parseScanEvent({ type: "stage_started", stage: "fetching", estimatedSeconds: 8 })).not.toBeNull();
    expect(parseScanEvent({ type: "log", stage: "fetching", message: "HTTP 200", level: "success" })).not.toBeNull();
    expect(parseScanEvent({ type: "screenshot", viewport: 360, status: "unavailable", reason: "Rendering is not installed" })).not.toBeNull();
    expect(parseScanEvent({ type: "screenshot", viewport: 360, status: "captured", imageData: "/9j/2Q==", firstImpression: { score: 75, purposeClear: true, singleClearCallToAction: true, trustSignalsVisible: false, textReadable: true } })).not.toBeNull();
    expect(parseScanEvent({ type: "finding", stage: "seo", finding: { module: "seo", severity: "low", title: "Missing title", explanation: "No title found", fix: "Add a title" } })).not.toBeNull();
    expect(parseScanEvent({ type: "metric", name: "response_time_ms", value: 123, unit: "milliseconds" })).not.toBeNull();
    expect(parseScanEvent({ type: "stage_done", stage: "rendering", status: "skipped" })).not.toBeNull();
    expect(parseStoredScanEvent({ id: 1, emittedAt: new Date().toISOString(), event: { type: "scan_done", status: "completed", reportSlug: "example-com" } })).not.toBeNull();
  });

  it("rejects malformed and unsupported events", () => {
    expect(parseScanEvent({ type: "stage_started", stage: "sending-email" })).toBeNull();
    expect(parseScanEvent({ type: "metric", name: "response_time_ms", value: "fast", unit: "milliseconds" })).toBeNull();
    expect(parseScanEvent({ type: "screenshot", viewport: 360, status: "captured", imageUrl: "javascript:alert(1)" })).toBeNull();
    expect(parseScanEvent({ type: "screenshot", viewport: 360, status: "captured", imageData: "not base64" })).toBeNull();
    expect(parseScanEvent({ type: "screenshot", viewport: 360, status: "captured", firstImpression: { score: 101, purposeClear: true, singleClearCallToAction: true, trustSignalsVisible: true, textReadable: true } })).toBeNull();
    expect(parseStoredScanEvent({ id: "one", emittedAt: "now", event: {} })).toBeNull();
  });
});
