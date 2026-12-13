import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createListing, getStore } from "@/lib/store";

const schema = z.object({
  siteId: z.string().min(1),
  type: z.enum(["SALE", "COFOUNDER", "HIRING"]),
  title: z.string().min(5).max(140),
  description: z.string().min(15).max(2000),
  askingPriceUsd: z.number().min(100).optional(),
  equityRange: z.string().max(60).optional(),
  payRange: z.string().max(80).optional()
});

export async function GET() {
  return NextResponse.json({
    listings: getStore().listings.filter((l) => l.status === "ACTIVE")
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to publish a listing." }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all required listing fields." }, { status: 400 });
  }
  const listing = createListing({
    ...parsed.data,
    actorEmail: user.email
  });
  if (!listing) {
    return NextResponse.json(
      { error: "Site must exist and have verified ownership before listing on a board." },
      { status: 400 }
    );
  }
  return NextResponse.json({ listing }, { status: 201 });
}
