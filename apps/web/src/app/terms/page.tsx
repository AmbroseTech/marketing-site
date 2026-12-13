import { GlassCard } from "@proofbase/ui";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Terms of Service</h1>
      <GlassCard className="space-y-4 p-6 text-sm font-medium text-slate-700">
        <p>
          <strong>1. Automated Estimates:</strong> Valuations, traffic estimates, and quality scores
          are automated estimates based on passive signals or owner-installed snippets. They are not
          financial appraisals, offers, or investment advice.
        </p>
        <p>
          <strong>2. Passive Scanning Only:</strong> Anyone may submit a public URL for passive
          analysis. Active security checks require verified domain ownership and explicit consent.
        </p>
        <p>
          <strong>3. No Escrow / No Holding of Funds:</strong> Proofbase never holds buyer or seller
          funds. Parties closing a site acquisition must use an independent third-party escrow
          service. Proofbase only collects its own platform fees (such as Featured Boosts) via
          Mastercard, Visa, and debit card payments.
        </p>
        <p>
          <strong>4. Organic Rank Integrity:</strong> Paid Boosts appear exclusively in slots
          labelled &ldquo;Featured&rdquo; and never alter organic category rankings, scores, or
          percentiles.
        </p>
        <p>
          <strong>5. Verification & Moderation:</strong> Listing on boards or purchasing boosts
          requires verified ownership. Fake or stolen site claims result in immediate listing and
          boost suspension.
        </p>
      </GlassCard>
    </div>
  );
}
