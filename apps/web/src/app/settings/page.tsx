import Link from "next/link";
import { GlassCard } from "@proofbase/ui";
import { getSessionUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getSessionUser();

  if (!session) {
    return (
      <div className="mx-auto max-w-lg">
        <GlassCard className="p-6 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-950">Account Settings</h1>
          <p className="text-sm font-medium text-slate-600">
            Sign in to edit your founder profile, manage notifications, or export your data.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Sign In
          </Link>
        </GlassCard>
      </div>
    );
  }

  const store = getStore();
  const profile = store.users.find((u) => u.email.toLowerCase() === session.email.toLowerCase());

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Account Settings</h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Manage your founder profile, public handle, and personal data export.
        </p>
      </div>

      <SettingsClient
        email={session.email}
        initialName={profile?.name ?? session.name}
        initialCountry={profile?.country ?? "Uganda"}
        initialXHandle={profile?.xHandle ?? ""}
      />
    </div>
  );
}
