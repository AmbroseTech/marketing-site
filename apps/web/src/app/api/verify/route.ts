import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getVerificationToken, verifySiteOwnership } from "@/lib/store";

const schema = z.object({
  siteId: z.string().min(1),
  method: z.enum(["DNS_TXT", "WELL_KNOWN_FILE", "META_TAG"])
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to verify ownership." }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification request." }, { status: 400 });
  }
  const site = verifySiteOwnership({
    siteId: parsed.data.siteId,
    method: parsed.data.method,
    actorEmail: user.email
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found." }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    site,
    token: getVerificationToken(site.id)
  });
}
