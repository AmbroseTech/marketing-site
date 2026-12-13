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
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-cyan-400/30 selection:text-cyan-100">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
        <footer className="mt-16 border-t border-slate-800/80 py-8 text-center text-xs text-slate-400">
          <p>
            Proofbase · Trust is the product. Passive scans only on unverified sites. Money never changes organic rank.
          </p>
        </footer>
      </body>
    </html>
  );
}
