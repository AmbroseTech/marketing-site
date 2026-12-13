import Link from "next/link";
import { ShieldCheck, Activity, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";

export async function Navbar() {
  const user = await getSessionUser();
  const appName = process.env.NEXT_PUBLIC_APP_NAME || "Proofbase";

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-400/15 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.4)]">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="font-mono text-lg font-bold tracking-tight">{appName}</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
          <Link href="/leaderboards" className="transition hover:text-cyan-300">
            Leaderboards
          </Link>
          <Link href="/boards/for-sale" className="transition hover:text-cyan-300">
            For Sale
          </Link>
          <Link href="/boards/cofounders" className="transition hover:text-cyan-300">
            Co-founders
          </Link>
          <Link href="/boards/hiring" className="transition hover:text-cyan-300">
            Hiring
          </Link>
          <Link href="/methodology" className="transition hover:text-cyan-300">
            Methodology
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25"
          >
            <ShieldCheck className="h-4 w-4 text-cyan-300" />
            Admin
          </Link>
          {user ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Activity className="h-3.5 w-3.5" />
              {user.email.split("@")[0]}
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:opacity-90"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
