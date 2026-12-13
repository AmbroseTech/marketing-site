"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GlassCard } from "@proofbase/ui";

export function SettingsClient({
  email,
  initialName,
  initialCountry,
  initialXHandle
}: {
  email: string;
  initialName: string;
  initialCountry: string;
  initialXHandle: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [country, setCountry] = useState(initialCountry);
  const [xHandle, setXHandle] = useState(initialXHandle);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, country, xHandle })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update profile.");
      setNotice("Profile saved.");
      router.refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleExport() {
    const res = await fetch("/api/profile");
    if (!res.ok) return;
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "proofbase-account-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <GlassCard className="p-6">
        <form onSubmit={saveProfile} className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-950">Founder Profile</h2>
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Account Email
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-sm font-bold text-slate-600"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Country
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
              X / Twitter Handle
            </label>
            <input
              type="text"
              value={xHandle}
              onChange={(e) => setXHandle(e.target.value)}
              placeholder="@yourhandle"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-950"
            />
          </div>

          {notice && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </GlassCard>

      <GlassCard className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-base font-extrabold text-slate-950">Data &amp; Session</h2>
          <p className="text-xs font-medium text-slate-600">
            Export your Proofbase profile and site records as JSON, or sign out of this browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50"
          >
            Export My Data (JSON)
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
          >
            Sign Out
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
