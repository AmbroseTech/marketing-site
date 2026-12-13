"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, Loader2 } from "lucide-react";

export function ScanForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = (await res.json()) as { site?: { slug: string }; error?: string };
      if (!res.ok || !data.site) {
        setError(data.error || "Scan failed.");
        setLoading(false);
        return;
      }
      router.push(`/report/${data.site.slug}`);
    } catch {
      setError("Network error while starting scan.");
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
            placeholder="Paste any website link (e.g. https://kampalapay.ug)"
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
      {error && <p className="mt-2 text-center text-xs font-semibold text-rose-600">{error}</p>}
    </form>
  );
}
