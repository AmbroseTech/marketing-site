import Link from "next/link";
import { getStore } from "@/lib/store";
import { InboxClient } from "@/components/InboxClient";

export const dynamic = "force-dynamic";

export default function DashboardInboxPage() {
  const store = getStore();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/dashboard" className="text-xs font-bold text-slate-500 hover:text-slate-900">
            ← Founder Dashboard
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">Owner Inbox</h1>
          <p className="text-sm font-medium text-slate-600">
            Review acquisition offers, co-founder applications, and hiring candidates in one place.
          </p>
        </div>
        <Link
          href="/boards/for-sale"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          Browse Marketplace Boards
        </Link>
      </div>

      <InboxClient initialOffers={store.offers} initialApplications={store.applications} />
    </div>
  );
}
