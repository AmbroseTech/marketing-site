import { describe, expect, it } from "vitest";
import { slideProgressPercent } from "./slideshow.js";

describe("slideshow progress", () => {
  it("reports a bounded percentage for the selected slide", () => {
    expect(slideProgressPercent(0, 5)).toBe(20);
    expect(slideProgressPercent(2, 5)).toBe(60);
    expect(slideProgressPercent(9, 5)).toBe(100);
    expect(slideProgressPercent(-1, 5)).toBe(20);
  });

  it("returns no progress for an empty slideshow", () => {
    expect(slideProgressPercent(0, 0)).toBe(0);
  });
});
