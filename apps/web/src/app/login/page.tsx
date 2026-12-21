import Link from "next/link";
import { GlassCard } from "@proofbase/ui";
import { DemoSignInForm } from "@/components/DemoSignInForm";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { googleAuthEnabled } from "@/auth";

export default async function LoginPage({
  searchParams
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const demoSignInEnabled = process.env.NODE_ENV !== "production";
  return (
    <div className="mx-auto max-w-md py-8 sm:py-12">
      <GlassCard className="space-y-5 p-6 sm:p-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Sign in to your workspace</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Sign in to claim your sites, manage your founder profile, and use your workspace.
          </p>
        </div>

        {params?.error && (
          <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            Google sign-in could not be completed. Please try again.
          </p>
        )}

        {googleAuthEnabled && <GoogleSignInButton />}

        {googleAuthEnabled && demoSignInEnabled && (
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="h-px flex-1 bg-slate-700" />
            <span>DEVELOPMENT PREVIEW</span>
            <span className="h-px flex-1 bg-slate-700" />
          </div>
        )}

        {demoSignInEnabled ? (
          <DemoSignInForm />
        ) : !googleAuthEnabled ? (
          <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-sm text-amber-200">
            Google sign-in is not configured for this deployment yet.
          </p>
        ) : null}

        {!googleAuthEnabled && demoSignInEnabled && (
          <p className="text-xs leading-5 text-slate-500">
            Google sign-in will appear after OAuth credentials are configured.
          </p>
        )}

        {!demoSignInEnabled && !googleAuthEnabled && (
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-cyan-400/30 px-4 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10">
            Return to home
          </Link>
        )}
      </GlassCard>
    </div>
  );
}
