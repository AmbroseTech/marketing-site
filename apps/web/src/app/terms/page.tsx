import { GlassCard } from "@proofbase/ui";

export const metadata = { title: "Terms of Service | Proofbase" };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Draft for legal review</p>
        <h1 className="mt-3 text-3xl font-bold text-white">Terms of Service</h1>
        <p className="mt-2 text-slate-400">Plain-language summary of the rules for using Proofbase.</p>
      </header>
      <GlassCard className="space-y-6 p-6 text-sm leading-7 text-slate-200 sm:p-8">
        <section>
          <h2 className="font-semibold text-white">Use the service responsibly</h2>
          <p className="mt-2">Only submit public websites you are allowed to scan. Unverified sites receive passive checks only. Active security checks require verified ownership and your clear consent. Do not use Proofbase to disrupt a site, violate another person’s rights, or publish misleading information.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Scores and valuations are estimates</h2>
          <p className="mt-2">Automated scores, traffic signals, category rankings, and valuation ranges are estimates based on available data. They are not an appraisal, investment advice, an offer, or a guarantee. Revenue remains self-reported unless a verified source is clearly identified.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Listings and transactions</h2>
          <p className="mt-2">Listings, offers, applications, and any eventual sale are between the users involved. Proofbase is not a party to a sale and does not hold, transfer, or escrow user funds. Buyers and sellers choose any third-party escrow provider themselves and should review its terms before using it.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Platform fees</h2>
          <p className="mt-2">When paid services such as boosts or monitoring are enabled, their fees are charged by Proofbase and processed through Pesapal. Pesapal is the payment processor; Proofbase does not hold user funds. Review the price and refund terms shown for a service before paying.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Keep information honest and secure</h2>
          <p className="mt-2">You are responsible for information and materials you submit, including listing details, revenue claims, and application content. Do not share passwords or transfer account control through a conversation. We may pause content that appears deceptive, unsafe, or reported for review.</p>
        </section>
        <p className="border-t border-slate-700 pt-4 text-xs text-slate-400">This draft must be reviewed by a qualified lawyer and aligned with the final service before launch.</p>
      </GlassCard>
    </article>
  );
}
