import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { appendAuditLog } from "@/lib/store";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    appendAuditLog(user.email, "auth.signout", user.role, "Signed out of session.");
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0
  });
  return response;
}
