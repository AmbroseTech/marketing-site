import Link from "next/link";
import { Activity, ShieldCheck, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";

const navigation = [
  { href: "/leaderboards", label: "Rankings" },
  { href: "/boards/for-sale", label: "For Sale" },
  { href: "/boards/cofounders", label: "Co-founders" },
  { href: "/boards/hiring", label: "Hiring" },
  { href: "/methodology", label: "Methodology" }
];

export async function Navbar() {
  const user = await getSessionUser();
  const appName = process.env.APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || "Proofbase";

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-400/15 bg-slate-950/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-16 items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate font-mono text-lg font-bold tracking-tight">{appName}</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-5 text-sm text-slate-300 lg:flex">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="whitespace-nowrap transition hover:text-cyan-300">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25"
              >
                <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                Admin
              </Link>
            )}
            <Link
              href={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90"
            >
              {user ? <Activity className="h-3.5 w-3.5" aria-hidden="true" /> : null}
              {user ? "Dashboard" : "Sign in"}
            </Link>
          </div>
        </div>

        <nav aria-label="More navigation" className="flex gap-5 overflow-x-auto border-t border-slate-800/70 py-2.5 text-xs text-slate-300 lg:hidden">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap py-1 transition hover:text-cyan-300">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}