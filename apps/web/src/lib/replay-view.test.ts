import { describe, expect, it } from "vitest";
import { describeReplayEvent, replayCursorAt } from "./replay-view";

describe("scan replay view", () => {
  it("turns stored events into evidence-based replay labels", () => {
    expect(describeReplayEvent({ type: "finding", stage: "seo", finding: { module: "seo", severity: "medium", title: "Missing description", explanation: "No description was found", fix: "Add a description" } })).toBe("MEDIUM · Missing description");
    expect(describeReplayEvent({ type: "metric", name: "response_time_ms", value: 250, unit: "milliseconds" })).toBe("Measured response time ms: 250 milliseconds");
    expect(describeReplayEvent({ type: "stage_done", stage: "rendering", status: "skipped", reason: "Browser is not configured" })).toContain("skipped · Browser is not configured");
  });

  it("maps replay progress to a fixed twenty-second duration", () => {
    expect(replayCursorAt(10_000, 40)).toBe(20);
    expect(replayCursorAt(20_000, 40)).toBe(40);
    expect(replayCursorAt(30_000, 40)).toBe(40);
    expect(replayCursorAt(10_000, 0)).toBe(0);
  });
});
