import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { appendAuditLog, getStore } from "@/lib/store";

const isProduction = process.env.NODE_ENV === "production";

const LoginSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(80).optional()
});

export async function POST(request: Request) {
  if (isProduction) {
    return NextResponse.json(
      { error: "Sign-in is not configured for this deployment yet." },
      { status: 503 }
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email address is required." }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const store = getStore();
  let user = store.users.find((u) => u.email.toLowerCase() === email);
  const role: "ADMIN" | "USER" = isAdminEmail(email) ? "ADMIN" : "USER";

  if (!user) {
    user = {
      id: `usr-${Date.now()}`,
      name: parsed.data.name?.trim() || email.split("@")[0] || "Founder",
      email,
      role,
      country: "Uganda",
      verifiedSitesCount: 0,
      responseRatePct: 100,
      createdAt: new Date().toISOString()
    };
    store.users.unshift(user);
  } else if (role === "ADMIN" && user.role !== "ADMIN") {
    user.role = "ADMIN";
  }

  const token = signSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role
  });

  appendAuditLog(user.email, "auth.signin", user.role, `Signed in as ${user.role} (${user.email}).`);

  const response = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });

  return response;
}
