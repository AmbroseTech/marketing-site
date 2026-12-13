import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createInstantScan, getStore } from "@/lib/store";

const isProduction = process.env.NODE_ENV === "production";

const CreateScanSchema = z.object({
  url: z.string().min(3).max(2048)
});

export async function GET() {
  const store = getStore();
  return NextResponse.json({ scans: store.scans.slice(0, 50) });
}

export async function POST(request: Request) {
  if (isProduction) {
    return NextResponse.json(
      { error: "Live scanning is not configured for this deployment yet." },
      { status: 503 }
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = CreateScanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid website URL." }, { status: 400 });
  }

  try {
    const user = await getSessionUser();
    const { scan, site } = createInstantScan(parsed.data.url, user?.email ?? "anonymous@visitor");
    return NextResponse.json({ scan, site }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to scan URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
