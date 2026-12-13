import { describe, expect, it } from "vitest";
import { makeReplaySafeScreenshot } from "./scan-screenshot-storage";

describe("scan screenshot replay storage", () => {
  const captured = {
    id: 4,
    emittedAt: "2026-12-13T10:00:00.000Z",
    event: { type: "screenshot", viewport: 360, status: "captured", imageData: "/9j/2Q==", highlights: [] }
  } as const;

  it("replaces transient image bytes with a same-origin image route", () => {
    const stored = makeReplaySafeScreenshot(captured as never, "/api/scan-images/abcdefghijklmnopqrst/360");
    expect(stored.event).toMatchObject({ type: "screenshot", status: "captured", imageUrl: "/api/scan-images/abcdefghijklmnopqrst/360" });
    expect(JSON.stringify(stored)).not.toContain("imageData");
    expect(JSON.stringify(stored)).not.toContain("/9j/2Q==");
  });

  it("records an explicit unavailable state if object storage cannot save the image", () => {
    const stored = makeReplaySafeScreenshot(captured as never, null);
    expect(stored.event).toMatchObject({ type: "screenshot", status: "unavailable", reason: "Screenshot storage is unavailable." });
    expect(JSON.stringify(stored)).not.toContain("imageData");
  });
});
