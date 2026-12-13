import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { runLivePassiveScan } from "@/lib/live-scanner";
import { getStore } from "@/lib/store";

const CreateScanSchema = z.object({
  url: z.string().min(3).max(2048)
});

export async function GET() {
  const store = getStore();
  return NextResponse.json({ scans: store.scans.slice(0, 50) });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = CreateScanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid website URL." }, { status: 400 });
  }

  try {
    const user = await getSessionUser();
    const { scan, site, liveFetched } = await runLivePassiveScan(
      parsed.data.url,
      user?.email ?? "anonymous@visitor"
    );
    return NextResponse.json({ scan, site, liveFetched }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to scan URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
