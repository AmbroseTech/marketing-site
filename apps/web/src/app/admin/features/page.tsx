import { notFound } from "next/navigation";
import { requireAdminUser } from "@/lib/auth";
import { FeaturesAdminClient } from "@/components/FeaturesAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminFeaturesPage() {
  const admin = await requireAdminUser();
  if (!admin) notFound();
  return <FeaturesAdminClient />;
}
