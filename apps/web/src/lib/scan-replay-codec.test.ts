import { describe, expect, it } from "vitest";
import { formatSseEvent, readSseEvent } from "./scan-replay-codec";

describe("scan replay SSE codec", () => {
  it("round-trips a validated stored scan event", () => {
    const event = { id: 3, emittedAt: "2026-12-13T10:00:00.000Z", event: { type: "log", stage: "fetching", message: "HTTP 200 received", level: "success" } } as const;
    expect(readSseEvent(formatSseEvent(event))).toEqual(event);
  });

  it("ignores heartbeats and rejects malformed data frames", () => {
    expect(readSseEvent(": ping")).toBeNull();
    expect(readSseEvent("data: {bad json}")).toBeNull();
    expect(readSseEvent("data: {\"id\":1,\"emittedAt\":\"now\",\"event\":{\"type\":\"secret\"}}" )).toBeNull();
  });
});
