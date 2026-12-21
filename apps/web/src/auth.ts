import { randomBytes } from "node:crypto";
import NextAuth, { type NextAuthResult } from "next-auth";
import Google from "next-auth/providers/google";
import { appendAuditLog, getStore } from "./lib/store";
import { isAdminEmail } from "./lib/roles";

export const googleAuthEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);

const authjs: NextAuthResult = NextAuth({
  providers: googleAuthEnabled ? [Google] : [],
  trustHost: process.env.AUTH_TRUST_HOST === "true",
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    signIn({ account, profile, user }) {
      if (account?.provider !== "google" || !user.email || profile?.email_verified !== true) {
        return false;
      }

      const email = user.email.trim().toLowerCase();
      const store = getStore();
      let accountUser = store.users.find((entry) => entry.email.toLowerCase() === email);
      const role = isAdminEmail(email) ? "ADMIN" : "USER";

      if (!accountUser) {
        accountUser = {
          id: `usr-${randomBytes(4).toString("hex")}`,
          name: user.name?.trim() || email.split("@")[0] || "Founder",
          email,
          role,
          country: "Uganda",
          verifiedSitesCount: 0,
          responseRatePct: 100,
          createdAt: new Date().toISOString()
        };
        store.users.unshift(accountUser);
      } else if (role === "ADMIN") {
        accountUser.role = "ADMIN";
      }

      appendAuditLog(email, "auth.signin", role, `Signed in with Google as ${role} (${email}).`);
      return true;
    }
  }
});

export const auth: NextAuthResult["auth"] = authjs.auth;
export const handlers: NextAuthResult["handlers"] = authjs.handlers;
export const signIn: NextAuthResult["signIn"] = authjs.signIn;
export const signOut: NextAuthResult["signOut"] = authjs.signOut;
