import { GlassCard } from "@proofbase/ui";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Privacy Policy</h1>
      <GlassCard className="space-y-4 p-6 text-sm font-medium text-slate-700">
        <p>
          <strong>1. No Cold Outreach:</strong> Proofbase never sends unsolicited emails or messages
          to site owners who have not signed up. Opted-in users can unsubscribe at any time.
        </p>
        <p>
          <strong>2. Cookie-Free Tracking Snippet:</strong> Our optional verification snippet
          (<code className="font-mono font-bold">/api/snippet.js</code>, under 2 KB) sets zero
          cookies, respects browser Do Not Track (<code className="font-mono">DNT=1</code>), and
          counts unique visitors using a daily-rotating privacy-preserving hash.
        </p>
        <p>
          <strong>3. Authentication Cookies:</strong> Signed-in sessions use a single signed,
          httpOnly, SameSite=Lax cookie (<code className="font-mono">proofbase_session</code>).
        </p>
        <p>
          <strong>4. Payments:</strong> Platform fee payments are processed securely via Mastercard,
          Visa, and debit card rails. Proofbase stores transaction references and receipts only,
          never raw card numbers or CVC codes.
        </p>
      </GlassCard>
    </div>
  );
}
