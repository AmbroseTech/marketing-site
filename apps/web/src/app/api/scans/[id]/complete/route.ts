import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { persistLiveScan, type LiveScanResult } from "@/lib/live-scan";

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
      headers: { "x-scan-token": token, ...(process.env.WORKER_API_TOKEN ? { Authorization: `Bearer ${process.env.WORKER_API_TOKEN}` } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000)
    });
    if (upstream.status === 202) return NextResponse.json({ status: "running" }, { status: 202 });
    if (!upstream.ok) return new Response(null, { status: upstream.status });
    const result = (await upstream.json()) as LiveScanResult;
    if (!result.report?.site?.normalizedUrl || !Array.isArray(result.report.findings) || typeof result.durationMs !== "number") {
      return NextResponse.json({ error: "The scan result was incomplete and could not be saved." }, { status: 502 });
    }
    const user = await getSessionUser();
    const saved = persistLiveScan(result.report.site.normalizedUrl, result, user?.email ?? "anonymous@visitor");
    const response = NextResponse.json({ status: "completed", site: { slug: saved.site.slug, domain: saved.site.domain }, scan: saved.scan });
    response.cookies.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: `/api/scans/${id}`, maxAge: 0 });
    return response;
  } catch {
    return NextResponse.json({ error: "The scan result could not be saved." }, { status: 503 });
  }
}
