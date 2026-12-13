"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Share2, Check, Copy } from "lucide-react";

export function ReportActionsClient({
  url,
  domain,
  slug,
  score,
  categoryName
}: {
  url: string;
  domain: string;
  slug: string;
  score: number;
  categoryName: string;
}) {
  const router = useRouter();
  const [rescanning, setRescanning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRescan() {
    setRescanning(true);
    setError(null);
    try {
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Live re-scan failed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Live re-scan failed.");
    } finally {
      setRescanning(false);
    }
  }

  function handleCopy() {
    const shareUrl = `${window.location.origin}/report/${slug}`;
    void navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tweetText = encodeURIComponent(
    `${domain} just scored ${score}/100 in ${categoryName} on Proofbase. See the full free passive audit:`
  );
  const tweetHref = `https://x.com/intent/tweet?text=${tweetText}`;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleRescan}
          disabled={rescanning}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${rescanning ? "animate-spin" : ""}`} />
          {rescanning ? "Scanning Live..." : "Re-scan Live"}
        </button>

        <a
          href={tweetHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
        >
          <Share2 className="h-3.5 w-3.5" />
          Tweet My Score
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-50"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied Link" : "Copy Link"}
        </button>
      </div>
      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
    </div>
  );
}
