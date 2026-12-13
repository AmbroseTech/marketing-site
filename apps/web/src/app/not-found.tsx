import Link from "next/link";
import { GlassCard } from "@proofbase/ui";
import { ScanBuddy } from "@proofbase/ui/illustrations";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-12">
      <GlassCard className="flex flex-col items-center p-8 text-center">
        <ScanBuddy expression="worried" size={120} />
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">404 · Page not found</p>
        <h1 className="mt-2 text-2xl font-bold text-white">Nori couldn’t find this page</h1>
        <p className="mt-2 text-sm leading-6 text-slate-300">The link may be old or the page may have moved. Go back home and choose another path.</p>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300">Back to home</Link>
      </GlassCard>
    </div>
  );
}
