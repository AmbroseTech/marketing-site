import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getStore, updateUserProfile } from "@/lib/store";

const schema = z.object({
  name: z.string().min(2).max(80).optional(),
  country: z.string().min(2).max(60).optional(),
  xHandle: z.string().max(40).optional()
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const store = getStore();
  const profile =
    store.users.find((u) => u.email.toLowerCase() === session.email.toLowerCase()) ??
    updateUserProfile({ email: session.email, name: session.name });
  return NextResponse.json({
    profile,
    sites: store.sites.filter((s) => s.ownerId === profile.id)
  });
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile fields." }, { status: 400 });
  }
  const profile = updateUserProfile({
    email: session.email,
    ...parsed.data
  });
  return NextResponse.json({ profile });
}
