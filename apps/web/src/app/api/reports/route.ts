import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createAbuseReport } from "@/lib/store";

const schema = z.object({
  targetType: z.enum(["site", "listing", "user"]),
  targetId: z.string().min(1),
  targetLabel: z.string().min(1).max(160),
  reason: z.string().min(5).max(800),
  reporterEmail: z.string().email().optional()
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid abuse report." }, { status: 400 });
  }
  const report = createAbuseReport({
    reporterEmail: user?.email ?? parsed.data.reporterEmail ?? "anonymous@reporter",
    targetType: parsed.data.targetType,
    targetId: parsed.data.targetId,
    targetLabel: parsed.data.targetLabel,
    reason: parsed.data.reason
  });
  return NextResponse.json({ report }, { status: 201 });
}
