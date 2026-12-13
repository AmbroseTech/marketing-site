import { describe, expect, it } from "vitest";
import { isAdminEmail, signSessionToken, verifySessionToken } from "./auth";
import { createInstantScan, getAdminOverview, resolveBoostTier } from "./store";

describe("Admin auth & platform telemetry", () => {
  it("grants ADMIN exclusively to ambroseabaasa1@gmail.com by default", () => {
    expect(isAdminEmail("ambroseabaasa1@gmail.com")).toBe(true);
    expect(isAdminEmail("AMBROSEABAASA1@GMAIL.COM")).toBe(true);
    expect(isAdminEmail("someoneelse@example.com")).toBe(false);
  });

  it("signs and verifies session cookies and rejects tampered tokens", () => {
    const token = signSessionToken({
      id: "usr-admin-ambrose",
      email: "ambroseabaasa1@gmail.com",
      name: "Ambrose Abaasa",
      role: "ADMIN"
    });
    const verified = verifySessionToken(token);
    expect(verified?.email).toBe("ambroseabaasa1@gmail.com");
    expect(verified?.role).toBe("ADMIN");

    expect(verifySessionToken(`${token}tampered`)).toBeNull();
    expect(verifySessionToken("invalid")).toBeNull();
  });

  it("aggregates site-wide admin overview and logs new scans", () => {
    const before = getAdminOverview();
    expect(before.kpis.totalSites).toBeGreaterThanOrEqual(10);
    expect(before.kpis.totalRevenueUsd).toBeGreaterThan(0);
    expect(before.boostTiers).toHaveLength(5);

    const { scan, site } = createInstantScan("https://new-uganda-startup.ug", "ambroseabaasa1@gmail.com");
    expect(scan.status).toBe("COMPLETED");
    expect(site.domain).toBe("new-uganda-startup.ug");

    const after = getAdminOverview();
    expect(after.kpis.scansTotal).toBe(before.kpis.scansTotal + 1);
    expect(after.auditLogs[0]?.action).toBe("scan.completed");
    expect(resolveBoostTier(45).name).toBe("Surge");
    expect(resolveBoostTier(180).name).toBe("Apex");
  });
});
