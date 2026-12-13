"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GlassCard } from "@proofbase/ui";

const demoSignInEnabled = process.env.NODE_ENV !== "production";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = (await response.json()) as { user?: { role: string }; error?: string };
      if (!response.ok) {
        setError(data.error || "Sign-in failed. Please try again.");
        setLoading(false);
        return;
      }
      router.push(data.user?.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setError("Connection problem. Check your internet and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8 sm:py-12">
      <GlassCard className="space-y-5 p-6 sm:p-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Sign in to your workspace</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            {demoSignInEnabled
              ? "This development preview uses demo email sign-in. Google and verified email links are not connected yet."
              : "Sign-in is not available in this deployment yet. You can still scan sites and read public reports."}
          </p>
        </div>

        {demoSignInEnabled ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm">
              <span className="text-slate-300">Email address</span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base text-white outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              />
            </label>
            {error && <p role="alert" aria-live="polite" className="text-sm text-rose-300">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="min-h-12 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Continue with demo sign-in"}
            </button>
          </form>
        ) : (
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-cyan-400/30 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">
            Return to home
          </Link>
        )}
      </GlassCard>
    </div>
  );
}