import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: `${process.env.NEXT_PUBLIC_APP_NAME || "Proofbase"} — Site Scanner, Rankings & Marketplace`,
  description:
    "Paste any website link for a free automated audit, category rank, estimated valuation, and verified founder marketplace."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
        <footer className="mt-16 border-t border-slate-200 bg-white py-8 text-center text-xs font-medium text-slate-500">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
            <p className="font-semibold text-slate-600">
              Proofbase · Trust is the product. Passive scans only on unverified sites. Money never changes organic rank.
            </p>
            <div className="flex flex-wrap items-center gap-4 font-bold text-slate-700">
              <a href="/pricing" className="hover:text-slate-950">Pricing</a>
              <a href="/methodology" className="hover:text-slate-950">Methodology</a>
              <a href="/bot" className="hover:text-slate-950">ProofbaseBot</a>
              <a href="/terms" className="hover:text-slate-950">Terms</a>
              <a href="/privacy" className="hover:text-slate-950">Privacy</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
