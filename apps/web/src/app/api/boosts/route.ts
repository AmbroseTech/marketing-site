import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createBoostOrder } from "@/lib/store";

const schema = z.object({
  siteId: z.string().min(1),
  amountUsd: z.number().min(3).max(200),
  currency: z.enum(["USD", "UGX", "KES"]).default("USD"),
  cardBrand: z.enum(["Visa", "Mastercard", "Debit Card"]).optional(),
  cardLast4: z.string().regex(/^\d{4}$/).optional()
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to boost a verified site." }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid boost amount or card payment details." }, { status: 400 });
  }
  const result = createBoostOrder({
    siteId: parsed.data.siteId,
    amountUsd: parsed.data.amountUsd,
    currency: parsed.data.currency,
    userEmail: user.email,
    cardBrand: parsed.data.cardBrand,
    cardLast4: parsed.data.cardLast4
  });
  if (!result) {
    return NextResponse.json(
      { error: "Site must exist and have verified ownership before purchasing a boost." },
      { status: 400 }
    );
  }
  return NextResponse.json(result, { status: 201 });
}
