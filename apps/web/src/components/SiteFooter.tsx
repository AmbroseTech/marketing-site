"use client";

import { EffectsToggle } from "@proofbase/ui/effects-toggle";
import Link from "next/link";

export function SiteFooter({ appName }: { appName: string }) {
  return (
    <footer className="relative z-10 mt-16 border-t border-slate-800/80 py-8 text-center text-xs text-slate-400">
      <p>
        {appName} · Trust is the product. Passive scans only on unverified sites. Money never changes organic rank.
      </p>
      <nav aria-label="Legal and product information" className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2">
        <Link href="/methodology" className="transition hover:text-cyan-300">Methodology</Link>
        <Link href="/terms" className="transition hover:text-cyan-300">Terms</Link>
        <Link href="/privacy" className="transition hover:text-cyan-300">Privacy</Link>
      </nav>
      <div className="mt-4 flex justify-center">
        <EffectsToggle />
      </div>
    </footer>
  );
}
