import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { appendAuditLog, getStore } from "@/lib/store";

const UpdateSiteSchema = z.object({
  siteId: z.string().min(1),
  status: z.enum(["ACTIVE", "PAUSED", "FLAGGED"]).optional(),
  verified: z.boolean().optional()
});

export async function PATCH(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateSiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid site update." }, { status: 400 });
  }

  const store = getStore();
  const site = store.sites.find((s) => s.id === parsed.data.siteId);
  if (!site) {
    return NextResponse.json({ error: "Site not found." }, { status: 404 });
  }

  if (parsed.data.status) {
    site.status = parsed.data.status;
    if (site.status === "PAUSED" || site.status === "FLAGGED") {
      for (const boost of store.boosts) {
        if (boost.siteId === site.id && boost.status === "ACTIVE") {
          boost.status = "PAUSED";
        }
      }
    }
  }

  if (typeof parsed.data.verified === "boolean") {
    site.verifiedAt = parsed.data.verified ? new Date().toISOString() : null;
    if (!parsed.data.verified) {
      for (const boost of store.boosts) {
        if (boost.siteId === site.id && boost.status === "ACTIVE") {
          boost.status = "PAUSED";
        }
      }
    }
  }

  appendAuditLog(
    admin.email,
    "site.admin_updated",
    site.domain,
    `Updated status=${site.status}, verified=${Boolean(site.verifiedAt)}.`
  );

  return NextResponse.json({ site });
}
