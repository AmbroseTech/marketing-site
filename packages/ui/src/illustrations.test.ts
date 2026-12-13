import { describe, expect, it } from "vitest";
import { workflowDiagramContent } from "./illustrations.js";

describe("workflow illustrations", () => {
  it("provides accessible descriptions and readable steps for every flow", () => {
    for (const diagram of Object.values(workflowDiagramContent)) {
      expect(diagram.title.trim().length).toBeGreaterThan(0);
      expect(diagram.description.trim().length).toBeGreaterThan(20);
      expect(diagram.steps.length).toBeGreaterThanOrEqual(4);
      expect(diagram.steps.every((step) => step.trim().length > 0)).toBe(true);
    }
  });

  it("keeps sale money in a third-party service chosen by the users", () => {
    expect(workflowDiagramContent.deal.description).toContain("Proofbase never holds the sale funds");
    expect(workflowDiagramContent.deal.steps).toContain("Their escrow");
  });
});
