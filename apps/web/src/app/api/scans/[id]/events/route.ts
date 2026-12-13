import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(id)) return new Response(null, { status: 404 });
  const cookieJar = await cookies();
  const token = cookieJar.get(`proofbase_scan_${id}`)?.value;
  const workerUrl = process.env.WORKER_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4001");
  if (!token || !workerUrl) return new Response(null, { status: 404 });
  try {
    const upstream = await fetch(`${workerUrl.replace(/\/$/, "")}/scans/${id}/events`, {
      headers: { Authorization: `Bearer ${token}`, ...(request.headers.get("last-event-id") ? { "Last-Event-ID": request.headers.get("last-event-id")! } : {}) },
      cache: "no-store",
      signal: request.signal
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no"
      }
    });
  } catch {
    return new Response("event: error\ndata: {\"error\":\"Scan stream unavailable\"}\n\n", {
      status: 503,
      headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" }
    });
  }
}
