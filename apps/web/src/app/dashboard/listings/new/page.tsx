import Link from "next/link";
import { getStore } from "@/lib/store";
import { NewListingClient } from "@/components/NewListingClient";

export const dynamic = "force-dynamic";

export default function NewListingPage() {
  const store = getStore();
  const verifiedSites = store.sites
    .filter((s) => Boolean(s.verifiedAt))
    .map((s) => ({ id: s.id, domain: s.domain, title: s.title }));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard" className="text-xs font-bold text-slate-500 hover:text-slate-900">
          ← Founder Dashboard
        </Link>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">
          Post a Marketplace Listing
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Only verified sites can be listed on the For Sale, Co-founders, or Hiring boards. Listings run for 60 days.
        </p>
      </div>

      <NewListingClient sites={verifiedSites} />
    </div>
  );
}
