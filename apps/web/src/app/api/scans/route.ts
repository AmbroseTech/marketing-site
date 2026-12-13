import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeUrl } from "@proofbase/scanner";
import { getSessionUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { createScanReplay } from "@/lib/scan-replay";

const isProduction = process.env.NODE_ENV === "production";

const CreateScanSchema = z.object({
  url: z.string().min(3).max(2048)
});

export async function GET() {
  const store = getStore();
  return NextResponse.json({ scans: store.scans.slice(0, 50) });
}

export async function POST(request: Request) {
  const workerUrl = process.env.WORKER_URL ?? (isProduction ? "" : "http://localhost:4001");
  if (!workerUrl || (isProduction && !process.env.DATABASE_URL)) {
    return NextResponse.json(
      { error: "The live scanning service is not configured for this deployment yet." },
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
    const upstream = await fetch(`${workerUrl.replace(/\/$/, "")}/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: parsed.data.url }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000)
    });
    const data = (await upstream.json().catch(() => null)) as { id?: string; accessToken?: string; error?: string } | null;
    if (!upstream.ok || !data?.id || !data.accessToken) {
      return NextResponse.json({ error: data?.error ?? "The scan worker could not start this scan." }, { status: upstream.status >= 500 ? 503 : 400 });
    }
    const replayReady = await createScanReplay(data.id, normalizeUrl(parsed.data.url).slug);
    if (isProduction && !replayReady) {
      await fetch(`${workerUrl.replace(/\/$/, "")}/scans/${data.id}/cancel`, {
        method: "POST",
        headers: { "x-scan-token": data.accessToken },
        cache: "no-store",
        signal: AbortSignal.timeout(3_000)
      }).catch(() => undefined);
      return NextResponse.json({ error: "Scan history storage is unavailable. Please try again later." }, { status: 503 });
    }
    const response = NextResponse.json({ scanId: data.id }, { status: 201 });
    response.cookies.set(`proofbase_scan_${data.id}`, data.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: `/api/scans/${data.id}`,
      maxAge: 15 * 60
    });
    return response;
  } catch (err) {
    const message = err instanceof Error && err.name === "TimeoutError"
      ? "The scan worker is taking too long to respond. Please try again."
      : "The scan worker is unavailable. Please try again shortly.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
