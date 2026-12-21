import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getStore } from "./store";
import { getAdminEmails, isAdminEmail } from "./roles";

export const SESSION_COOKIE_NAME = "proofbase_session";
export { DEFAULT_ADMIN_EMAIL, getAdminEmails, isAdminEmail } from "./roles";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "proofbase-dev-secret-change-in-production";
}

export function signSessionToken(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify(user)).toString("base64url");
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expected = crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionUser;
    if (!parsed.email || !parsed.id) return null;
    return {
      ...parsed,
      role: isAdminEmail(parsed.email) ? "ADMIN" : parsed.role
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
    const { auth } = await import("../auth");
    const authSession = await auth();
    const email = authSession?.user?.email?.trim().toLowerCase();
    if (email) {
      const accountUser = getStore().users.find((entry) => entry.email.toLowerCase() === email);
      const name = accountUser?.name || authSession?.user?.name?.trim() || email;
      return {
        id: accountUser?.id ?? email,
        email,
        name,
        role: isAdminEmail(email) ? "ADMIN" : "USER"
      };
    }
  }

  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireAdminUser(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN" || !isAdminEmail(user.email)) {
    return null;
  }
  return user;
}
