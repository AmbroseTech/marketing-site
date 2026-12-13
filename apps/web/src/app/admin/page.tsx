import { getSessionUser, isAdminEmail } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  const isAdmin = Boolean(user && user.role === "ADMIN" && isAdminEmail(user.email));

  return (
    <AdminDashboardClient
      initialAuthenticated={isAdmin}
      initialEmail={user?.email ?? null}
    />
  );
}
