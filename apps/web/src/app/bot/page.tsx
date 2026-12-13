import { GlassCard, StatusPill } from "@proofbase/ui";

export default function BotPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <StatusPill label="ProofbaseBot/1.0 · Passive Scanner" tone="sky" />
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          ProofbaseBot Crawler & Opt-Out Policy
        </h1>
        <p className="mt-2 text-sm font-medium text-slate-600">
          ProofbaseBot performs passive, read-only public checks only. We never run active security
          tests unless the verified site owner explicitly consents.
        </p>
      </div>

      <GlassCard className="space-y-4 p-6">
        <h2 className="text-lg font-extrabold text-slate-900">User-Agent & Rate Limits</h2>
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs font-bold text-slate-900">
          User-Agent: ProofbaseBot/1.0 (+https://proofbase.app/bot)
        </pre>
        <ul className="list-disc space-y-1.5 pl-5 text-sm font-medium text-slate-700">
          <li>
            <strong>Rate limit:</strong> Maximum 2 requests per second per host, 24-hour scan cache.
          </li>
          <li>
            <strong>Ports & SSRF:</strong> Public HTTP/HTTPS (ports 80 and 443) only. All private,
            loopback, link-local, and cloud-metadata IPs are strictly blocked.
          </li>
          <li>
            <strong>Robots.txt:</strong> Strictly honoured for crawling.
          </li>
        </ul>
      </GlassCard>

      <GlassCard className="space-y-3 p-6">
        <h2 className="text-lg font-extrabold text-slate-900">How to Opt Out</h2>
        <p className="text-sm font-medium text-slate-600">
          Add the following directive to your <code className="font-mono font-bold">/robots.txt</code>{" "}
          file to block ProofbaseBot from crawling your site:
        </p>
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs font-bold text-slate-900">{`User-agent: ProofbaseBot
Disallow: /`}</pre>
      </GlassCard>
    </div>
  );
}
