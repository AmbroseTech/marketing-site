import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(id)) return new Response(null, { status: 404 });
  const token = (await cookies()).get(`proofbase_scan_${id}`)?.value;
  const workerUrl = process.env.WORKER_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4001");
  if (!token || !workerUrl) return new Response(null, { status: 404 });
  try {
    const upstream = await fetch(`${workerUrl.replace(/\/$/, "")}/scans/${id}/cancel`, {
      method: "POST",
      headers: { "x-scan-token": token, ...(process.env.WORKER_API_TOKEN ? { Authorization: `Bearer ${process.env.WORKER_API_TOKEN}` } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000)
    });
    return NextResponse.json(await upstream.json().catch(() => ({ cancelled: false })), { status: upstream.status });
  } catch {
    return NextResponse.json({ error: "The scan worker could not be reached." }, { status: 503 });
  }
}
