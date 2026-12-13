import Link from "next/link";
import { ShieldCheck, Activity } from "lucide-react";
import { getSessionUser } from "@/lib/auth";

export async function Navbar() {
  const user = await getSessionUser();
  const appName = process.env.NEXT_PUBLIC_APP_NAME || "Proofbase";
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-slate-950">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 font-mono text-sm font-extrabold text-white">
            P
          </span>
          <span className="text-lg font-extrabold tracking-tight">{appName}</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
          <Link href="/leaderboards" className="transition hover:text-slate-950">
            Leaderboards
          </Link>
          <Link href="/boards/for-sale" className="transition hover:text-slate-950">
            For Sale
          </Link>
          <Link href="/boards/cofounders" className="transition hover:text-slate-950">
            Co-founders
          </Link>
          <Link href="/boards/hiring" className="transition hover:text-slate-950">
            Hiring
          </Link>
          <Link href="/pricing" className="transition hover:text-slate-950">
            Pricing
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 transition hover:bg-slate-100"
            >
              <ShieldCheck className="h-4 w-4 text-slate-900" />
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-900 transition hover:bg-slate-200"
              >
                <Activity className="h-3.5 w-3.5" />
                Dashboard
              </Link>
              <Link
                href="/settings"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Settings
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-slate-950 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
