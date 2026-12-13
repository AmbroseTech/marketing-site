import { describe, expect, it } from "vitest";
import { isAdminEmail, signSessionToken, verifySessionToken } from "./auth";
import {
  createAbuseReport,
  createApplication,
  createBoostOrder,
  createInstantScan,
  createListing,
  createOffer,
  getAdminOverview,
  getStore,
  getVerificationToken,
  renderSiteBadgeSvg,
  resolveBoostTier,
  updateApplicationStage,
  updateOfferStatus,
  updateUserProfile,
  verifySiteOwnership
} from "./store";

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

  it("enforces ownership verification before boosts and renders SVG rank badges", () => {
    const { site } = createInstantScan("https://verify-flow-test.ug", "founder@verify-flow-test.ug");
    expect(site.verifiedAt).toBeNull();

    // Unverified sites cannot purchase a boost
    const blockedBoost = createBoostOrder({
      siteId: site.id,
      amountUsd: 25,
      currency: "UGX",
      userEmail: "founder@verify-flow-test.ug"
    });
    expect(blockedBoost).toBeNull();

    const token = getVerificationToken(site.id);
    expect(token).toHaveLength(20);

    const verified = verifySiteOwnership({
      siteId: site.id,
      method: "DNS_TXT",
      actorEmail: "founder@verify-flow-test.ug"
    });
    expect(verified?.verifiedAt).toBeTruthy();

    const boostOrder = createBoostOrder({
      siteId: site.id,
      amountUsd: 25,
      currency: "UGX",
      userEmail: "founder@verify-flow-test.ug"
    });
    expect(boostOrder?.tier.name).toBe("Rise");
    expect(boostOrder?.payment.localCurrency).toBe("UGX");
    expect(boostOrder?.boost.status).toBe("ACTIVE");

    const svg = renderSiteBadgeSvg(verified!);
    expect(svg).toContain("<svg");
    expect(svg).toContain("Proofbase Verified");
    expect(svg).toContain("verify-flow-test.ug");
  });

  it("handles offers, Kanban application stages, and abuse reports", () => {
    const store = getStore();
    const saleListing = store.listings.find((l) => l.type === "SALE")!;
    const hiringListing = store.listings.find((l) => l.type !== "SALE")!;

    const offer = createOffer({
      listingId: saleListing.id,
      buyerEmail: "buyer@example.com",
      amountUsd: 42000,
      message: "Interested in closing via Escrow.com within 14 days."
    });
    expect(offer?.status).toBe("PENDING");

    const updatedOffer = updateOfferStatus({
      offerId: offer!.id,
      status: "ACCEPTED",
      actorEmail: "ambroseabaasa1@gmail.com"
    });
    expect(updatedOffer?.status).toBe("ACCEPTED");

    const application = createApplication({
      listingId: hiringListing.id,
      applicantEmail: "engineer@example.com",
      fitScore: 5
    });
    expect(application?.status).toBe("NEW");

    const movedApp = updateApplicationStage({
      applicationId: application!.id,
      status: "INTERVIEW",
      fitScore: 5,
      actorEmail: "ambroseabaasa1@gmail.com"
    });
    expect(movedApp?.status).toBe("INTERVIEW");

    const report = createAbuseReport({
      reporterEmail: "trust@example.com",
      targetType: "site",
      targetId: store.sites[0]!.id,
      targetLabel: store.sites[0]!.domain,
      reason: "Test moderation report."
    });
    expect(report.status).toBe("OPEN");
  });

  it("enforces verified ownership for new listings and updates founder profiles", () => {
    const store = getStore();
    const unverified = store.sites.find((s) => !s.verifiedAt)!;
    const verified = store.sites.find((s) => Boolean(s.verifiedAt))!;

    expect(
      createListing({
        siteId: unverified.id,
        type: "SALE",
        title: "Blocked Unverified Listing",
        description: "Should fail because ownership is not verified.",
        askingPriceUsd: 5000,
        actorEmail: "founder@example.com"
      })
    ).toBeNull();

    const listing = createListing({
      siteId: verified.id,
      type: "HIRING",
      title: "Senior Full-Stack Engineer",
      description: "Remote role building fast web apps for East Africa.",
      payRange: "$3,000/mo",
      actorEmail: "founder@example.com"
    });
    expect(listing?.status).toBe("ACTIVE");
    expect(listing?.type).toBe("HIRING");

    const updated = updateUserProfile({
      email: "newfounder@example.com",
      name: "Sarah Kato",
      country: "Uganda",
      xHandle: "@sarahkato"
    });
    expect(updated.name).toBe("Sarah Kato");
    expect(updated.xHandle).toBe("@sarahkato");
  });
});
