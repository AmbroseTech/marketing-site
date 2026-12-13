"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Radar, ArrowRight, Loader2 } from "lucide-react";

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
        className={`flex flex-col gap-2 rounded-2xl border border-cyan-400/30 bg-slate-950/80 p-2 shadow-[0_0_40px_rgba(34,211,238,0.12)] sm:flex-row sm:items-center ${
          compact ? "max-w-xl" : "max-w-2xl mx-auto"
        }`}
      >
        <div className="flex flex-1 items-center gap-2.5 px-3">
          <Radar className="h-5 w-5 shrink-0 text-cyan-400" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste any website link (e.g. https://kampalapay.ug)"
            aria-label="Website URL to scan"
            className="w-full bg-transparent py-2.5 text-sm text-white placeholder-slate-400 outline-none sm:text-base"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-95 disabled:opacity-60"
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
      {error && <p className="mt-2 text-center text-xs text-rose-400">{error}</p>}
    </form>
  );
}
