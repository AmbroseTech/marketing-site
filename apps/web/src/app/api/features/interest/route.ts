import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getStore } from "@/lib/store";

const InterestSchema = z.object({ key: z.string().min(1) });

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in to save your interest." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = InterestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid feature key." }, { status: 400 });
  const store = getStore();
  const flag = store.featureFlags.find((item) => item.key === parsed.data.key);
  if (!flag || !flag.comingSoon) return NextResponse.json({ error: "This feature is not collecting interest." }, { status: 404 });
  if (!store.featureInterests.some((item) => item.flagKey === flag.key && item.email.toLowerCase() === user.email.toLowerCase())) {
    store.featureInterests.push({ flagKey: flag.key, email: user.email, createdAt: new Date().toISOString() });
  }
  return NextResponse.json({ interested: true });
}
