import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createOffer, getStore, updateOfferStatus } from "@/lib/store";

const createSchema = z.object({
  listingId: z.string().min(1),
  amountUsd: z.number().min(100),
  message: z.string().min(5).max(1000),
  buyerEmail: z.string().email().optional()
});

const patchSchema = z.object({
  offerId: z.string().min(1),
  status: z.enum(["PENDING", "COUNTERED", "ACCEPTED", "DECLINED", "IN_ESCROW"])
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  return NextResponse.json({ offers: getStore().offers });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid offer payload." }, { status: 400 });
  }
  const buyerEmail = user?.email ?? parsed.data.buyerEmail;
  if (!buyerEmail) {
    return NextResponse.json({ error: "Sign in or provide a buyer email." }, { status: 401 });
  }
  const offer = createOffer({
    listingId: parsed.data.listingId,
    buyerEmail,
    amountUsd: parsed.data.amountUsd,
    message: parsed.data.message
  });
  if (!offer) {
    return NextResponse.json({ error: "For-sale listing not found." }, { status: 404 });
  }
  return NextResponse.json({ offer }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid offer status update." }, { status: 400 });
  }
  const offer = updateOfferStatus({
    offerId: parsed.data.offerId,
    status: parsed.data.status,
    actorEmail: user.email
  });
  if (!offer) {
    return NextResponse.json({ error: "Offer not found." }, { status: 404 });
  }
  return NextResponse.json({ offer });
}
