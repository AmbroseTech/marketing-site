import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { BackgroundEffects } from "@/components/BackgroundEffects";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: `${process.env.APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || "Proofbase"} — Site Scanner, Rankings & Marketplace`,
  description:
    "Paste any website link for a free automated audit, category rank, estimated valuation, and verified founder marketplace."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const appName = process.env.APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || "Proofbase";
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-cyan-400/30 selection:text-cyan-100">
        <BackgroundEffects />
        <div className="relative z-10">
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
          <SiteFooter appName={appName} />
        </div>
      </body>
    </html>
  );
}
