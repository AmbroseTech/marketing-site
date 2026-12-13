"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Radar } from "lucide-react";

export function ScanForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!url.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = (await response.json()) as { site?: { slug: string }; error?: string };

      if (!response.ok || !data.site) {
        setError(data.error || "We could not start this scan. Check the address and try again.");
        setLoading(false);
        return;
      }

      router.push(`/report/${data.site.slug}`);
    } catch {
      setError("Connection problem. Check your internet and try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full" aria-busy={loading}>
      <div
        className={`mx-auto flex w-full flex-col gap-2 rounded-2xl border border-cyan-400/30 bg-slate-950/90 p-2 shadow-[0_0_40px_rgba(34,211,238,0.12)] sm:flex-row sm:items-center ${
          compact ? "max-w-xl" : "max-w-2xl"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3">
          <Radar className="h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
          <input
            id={compact ? "compact-scan-url" : "scan-url"}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Paste a website address"
            aria-label="Website address to scan"
            aria-describedby={error ? "scan-error" : "scan-help"}
            aria-invalid={Boolean(error)}
            className="w-full min-w-0 bg-transparent py-3 text-sm text-white placeholder-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:text-base"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Starting scan...
            </>
          ) : (
            <>
              Scan free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
      <p id="scan-help" className="mt-2 text-center text-xs text-slate-400">
        Enter a domain or full link. No account is needed to read a report.
      </p>
      {error && (
        <p id="scan-error" role="alert" aria-live="polite" className="mt-2 text-center text-sm text-rose-300">
          {error}
        </p>
      )}
    </form>
  );
}