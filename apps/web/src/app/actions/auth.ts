"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { appendAuditLog } from "@/lib/store";

export async function signOutUser() {
  const user = await getSessionUser();
  if (user) {
    appendAuditLog(user.email, "auth.signout", user.role, "Signed out of session.");
  }

  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
    const { signOut } = await import("../../auth");
    await signOut({ redirectTo: "/" });
  }
  redirect("/");
}
