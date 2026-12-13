"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";

const LIVE_STAGES = [
  "Resolving DNS & checking SSRF safety rules...",
  "Fetching live HTML & security headers as ProofbaseBot/1.0...",
  "Analyzing performance, SEO, accessibility & tech stack...",
  "Computing valuation range & category rank..."
];

export function ScanForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setStageIdx(0);
    setError(null);

    const timer = setInterval(() => {
      setStageIdx((prev) => (prev < LIVE_STAGES.length - 1 ? prev + 1 : prev));
    }, 650);

    try {
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = (await res.json()) as {
        scan?: { id: string };
        site?: { slug: string };
        error?: string;
      };
      clearInterval(timer);
      if (!res.ok || !data.site) {
        setError(data.error || "Scan failed.");
        setLoading(false);
        return;
      }
      router.push(data.scan ? `/scan/${data.scan.id}` : `/report/${data.site.slug}`);
    } catch {
      clearInterval(timer);
      setError("Network error while scanning website.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div
        className={`flex flex-col gap-2 rounded-xl border border-slate-300 bg-white p-1.5 shadow-sm focus-within:border-slate-950 sm:flex-row sm:items-center ${
          compact ? "max-w-xl" : "max-w-2xl mx-auto"
        }`}
      >
        <div className="flex flex-1 items-center gap-2.5 px-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste any live website URL (e.g. https://example.com)"
            aria-label="Website URL to scan"
            className="w-full bg-transparent py-2.5 text-sm font-medium text-slate-950 placeholder-slate-400 outline-none sm:text-base"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              Scan Free
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {loading && (
        <div
          className={`mt-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left ${
            compact ? "max-w-xl" : "max-w-2xl mx-auto"
          }`}
        >
          <div className="space-y-1.5">
            {LIVE_STAGES.map((stage, i) => (
              <div key={stage} className="flex items-center gap-2 text-xs">
                {i < stageIdx ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : i === stageIdx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-900" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                )}
                <span className={i <= stageIdx ? "font-bold text-slate-900" : "font-medium text-slate-400"}>
                  {stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-center text-xs font-bold text-rose-600">{error}</p>}
    </form>
  );
}
