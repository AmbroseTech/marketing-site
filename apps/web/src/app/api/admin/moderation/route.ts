import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { appendAuditLog, getStore } from "@/lib/store";

const ModerationSchema = z.object({
  reportId: z.string().min(1),
  action: z.enum(["resolve", "dismiss", "pause_target"]),
  resolution: z.string().max(400).optional()
});

export async function POST(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ModerationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation payload." }, { status: 400 });
  }

  const store = getStore();
  const report = store.abuseReports.find((r) => r.id === parsed.data.reportId);
  if (!report) {
    return NextResponse.json({ error: "Abuse report not found." }, { status: 404 });
  }

  if (parsed.data.action === "dismiss") {
    report.status = "DISMISSED";
    report.resolution = parsed.data.resolution || "Dismissed by admin after review.";
  } else if (parsed.data.action === "resolve") {
    report.status = "RESOLVED";
    report.resolution = parsed.data.resolution || "Resolved by admin.";
  } else if (parsed.data.action === "pause_target") {
    report.status = "RESOLVED";
    report.resolution = parsed.data.resolution || "Target paused and active boosts halted.";
    if (report.targetType === "site") {
      const site = store.sites.find((s) => s.id === report.targetId);
      if (site) site.status = "PAUSED";
      for (const boost of store.boosts) {
        if (boost.siteId === report.targetId && boost.status === "ACTIVE") {
          boost.status = "PAUSED";
        }
      }
      for (const listing of store.listings) {
        if (listing.siteId === report.targetId && listing.status === "ACTIVE") {
          listing.status = "PAUSED";
        }
      }
    } else if (report.targetType === "listing") {
      const listing = store.listings.find((l) => l.id === report.targetId);
      if (listing) listing.status = "PAUSED";
    }
  }

  appendAuditLog(
    admin.email,
    `moderation.${parsed.data.action}`,
    report.targetLabel,
    `Report ${report.id} marked ${report.status}: ${report.resolution}`
  );

  return NextResponse.json({ report });
}
