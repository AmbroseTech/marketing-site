import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/store";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Admin access required (ambroseabaasa1@gmail.com)." },
      { status: 403 }
    );
  }
  return NextResponse.json({
    admin: { email: admin.email, name: admin.name },
    ...getAdminOverview()
  });
}
