import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { persistLiveScan, type LiveScanResult } from "@/lib/live-scan";
import { finishScanReplay } from "@/lib/scan-replay";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(id)) return new Response(null, { status: 404 });
  const cookieJar = await cookies();
  const cookieName = `proofbase_scan_${id}`;
  const token = cookieJar.get(cookieName)?.value;
  const workerUrl = process.env.WORKER_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4001");
  if (!token || !workerUrl) return new Response(null, { status: 404 });
  try {
    const upstream = await fetch(`${workerUrl.replace(/\/$/, "")}/scans/${id}/result`, {
      headers: { "x-scan-token": token },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000)
    });
    if (upstream.status === 202) return NextResponse.json({ status: "running" }, { status: 202 });
    if (!upstream.ok) return new Response(null, { status: upstream.status });
    const data = (await upstream.json()) as { status?: string; error?: string } & Partial<LiveScanResult>;
    if (data.status === "failed" || data.status === "cancelled") {
      const terminalStatus = data.status === "failed" ? "FAILED" : "CANCELLED";
      await finishScanReplay(id, terminalStatus);
      const response = NextResponse.json({ status: data.status, error: data.error });
      expireScanCookie(response, cookieName, id);
      return response;
    }
    if (data.status !== "completed") return NextResponse.json({ error: "The scan result was incomplete and could not be saved." }, { status: 502 });
    const result = data as LiveScanResult;
    if (!result.report?.site?.normalizedUrl || !Array.isArray(result.report.findings) || typeof result.durationMs !== "number") {
      return NextResponse.json({ error: "The scan result was incomplete and could not be saved." }, { status: 502 });
    }
    const user = await getSessionUser();
    const saved = persistLiveScan(result.report.site.normalizedUrl, result, user?.email ?? "anonymous@visitor");
    await finishScanReplay(id, "COMPLETED", saved.site.slug);
    const response = NextResponse.json({ status: "completed", site: { slug: saved.site.slug, domain: saved.site.domain }, scan: saved.scan });
    expireScanCookie(response, cookieName, id);
    return response;
  } catch {
    return NextResponse.json({ error: "The scan result could not be saved." }, { status: 503 });
  }
}

function expireScanCookie(response: NextResponse, cookieName: string, id: string) {
  response.cookies.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: `/api/scans/${id}`, maxAge: 0 });
}
