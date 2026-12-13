import { GlassCard } from "@proofbase/ui";

export const metadata = { title: "Privacy | Proofbase" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">Draft for legal review</p>
        <h1 className="mt-3 text-3xl font-bold text-white">Privacy</h1>
        <p className="mt-2 text-slate-400">What Proofbase may process and how the product is designed to use it.</p>
      </header>
      <GlassCard className="space-y-6 p-6 text-sm leading-7 text-slate-200 sm:p-8">
        <section>
          <h2 className="font-semibold text-white">Information used by the service</h2>
          <p className="mt-2">Depending on the features you use, this can include the public URL you submit and scan results; account and profile details; listings, offers, applications, and conversations; and basic service, security, and payment records. A scan reads public pages and should not include private or password-protected content.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Why it is used</h2>
          <p className="mt-2">Information is used to provide reports, rankings, account features, and marketplace communications; protect the service from abuse; and meet record-keeping requirements. Public reports and listings may display information that you choose to publish.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Payments and third parties</h2>
          <p className="mt-2">When paid services are enabled, Pesapal processes payments for Proofbase’s own fees. The payment processor handles checkout details; Proofbase may retain payment references needed to manage the service and receipts. Proofbase does not hold money for a buyer or seller. If you choose a third-party escrow service for a sale, that provider has its own privacy terms.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Tracking and messages</h2>
          <p className="mt-2">If the optional site tracking snippet is offered, its install screen will explain its cookie, Do Not Track, and visitor-counting behaviour before you enable it. Product emails are sent only to opted-in users and include an unsubscribe option when that feature is available.</p>
        </section>
        <section>
          <h2 className="font-semibold text-white">Your choices</h2>
          <p className="mt-2">You should be able to control public profile details, notification preferences, and submitted content in account settings. The full export and deletion controls are part of the launch requirements and must be enabled before production launch.</p>
        </section>
        <p className="border-t border-slate-700 pt-4 text-xs text-slate-400">This draft needs legal review, including review for applicable privacy laws, and must be updated to match the deployed product before launch.</p>
      </GlassCard>
    </article>
  );
}
