import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, EXCHANGE_RATES, getStore, resolveBoostTier } from "@/lib/store";

const PesapalIpnSchema = z.object({
  merchantReference: z.string().min(3),
  trackingId: z.string().min(3),
  siteId: z.string().min(1),
  userEmail: z.string().email(),
  amountUsd: z.number().min(3).max(200),
  verifiedStatus: z.enum(["COMPLETED", "PENDING", "FAILED"])
});

const isProduction = process.env.NODE_ENV === "production";

export async function POST(request: Request) {
  if (isProduction) {
    return NextResponse.json(
      { error: "Pesapal transaction status verification is not configured for this deployment." },
      { status: 503 }
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = PesapalIpnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Pesapal IPN payload." }, { status: 400 });
  }

  const store = getStore();
  const existing = store.payments.find((p) => p.merchantReference === parsed.data.merchantReference);
  if (existing) {
    return NextResponse.json({ idempotent: true, payment: existing });
  }

  const site = store.sites.find((s) => s.id === parsed.data.siteId);
  if (!site || !site.verifiedAt) {
    return NextResponse.json(
      { error: "Boost activation requires a verified site." },
      { status: 400 }
    );
  }

  const tier = resolveBoostTier(parsed.data.amountUsd);
  const payment = {
    id: `pay-${Date.now()}`,
    userEmail: parsed.data.userEmail,
    provider: "pesapal" as const,
    merchantReference: parsed.data.merchantReference,
    trackingId: parsed.data.trackingId,
    purpose: `${tier.name} Boost (${tier.durationDays}d) — ${site.domain}`,
    amountUsd: parsed.data.amountUsd,
    localAmount: parsed.data.amountUsd * EXCHANGE_RATES.UGX,
    localCurrency: "UGX" as const,
    status: parsed.data.verifiedStatus,
    createdAt: new Date().toISOString()
  };

  store.payments.unshift(payment);

  if (parsed.data.verifiedStatus === "COMPLETED") {
    store.boosts.unshift({
      id: `bst-${Date.now()}`,
      siteId: site.id,
      domain: site.domain,
      amountUsd: parsed.data.amountUsd,
      tier: tier.name,
      status: "ACTIVE",
      impressions: 0,
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + tier.durationDays * 86400_000).toISOString()
    });
  }

  appendAuditLog(
    parsed.data.userEmail,
    "pesapal.ipn",
    parsed.data.merchantReference,
    `Pesapal status ${parsed.data.verifiedStatus} for $${parsed.data.amountUsd} (${tier.name}).`
  );

  return NextResponse.json({ idempotent: false, payment }, { status: 201 });
}
