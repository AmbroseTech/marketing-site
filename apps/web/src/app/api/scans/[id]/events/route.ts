import { cookies } from "next/headers";
import { appendScanReplayEvent, finishScanReplay, getScanReplayForJob, hasScanReplay } from "@/lib/scan-replay";
import { formatSseEvent, readSseEvent } from "@/lib/scan-replay-codec";
import { sanitizeScreenshotForReplay } from "@/lib/scan-screenshot-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(id)) return new Response(null, { status: 404 });
  const cookieJar = await cookies();
  const token = cookieJar.get(`proofbase_scan_${id}`)?.value;
  const workerUrl = process.env.WORKER_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4001");
  if (!token || !workerUrl) return new Response(null, { status: 404 });
  const replayEnabled = await hasScanReplay(id);
  const lastEventId = Number(request.headers.get("last-event-id") ?? 0);
  try {
    const upstream = await fetch(`${workerUrl.replace(/\/$/, "")}/scans/${id}/events`, {
      headers: { Authorization: `Bearer ${token}`, ...(lastEventId ? { "Last-Event-ID": String(lastEventId) } : {}) },
      cache: "no-store",
      signal: request.signal
    });
    if (!upstream.ok) {
      if (replayEnabled && upstream.status === 404) {
        const stored = await getScanReplayForJob(id, lastEventId);
        if (stored.length) return new Response(stored.map(formatSseEvent).join(""), { status: 200, headers: sseHeaders });
      }
      return new Response(null, { status: upstream.status });
    }
    if (!upstream.body) return new Response(null, { status: 502 });
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let pending = "";
    let persistenceHealthy = replayEnabled;
    const forwarded = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            pending += decoder.decode();
            if (pending.trim()) {
              const transformed = await transformFrame(pending, id, replayEnabled);
              if (replayEnabled && !transformed.persisted) persistenceHealthy = false;
              controller.enqueue(encoder.encode(transformed.frame));
            }
            if (replayEnabled && !persistenceHealthy) await finishScanReplay(id, "PERSIST_FAILED");
            controller.close();
            return;
          }
          pending += decoder.decode(value, { stream: true });
          const frames = pending.split(/\r?\n\r?\n/);
          pending = frames.pop() ?? "";
          const output: string[] = [];
          for (const frame of frames) {
            if (!frame.trim()) continue;
            const transformed = await transformFrame(frame, id, replayEnabled);
            if (replayEnabled && !transformed.persisted) persistenceHealthy = false;
            output.push(transformed.frame);
          }
          if (output.length) controller.enqueue(encoder.encode(output.join("")));
        } catch (error) {
          controller.error(error);
          await reader.cancel(error).catch(() => undefined);
          if (replayEnabled && !persistenceHealthy) await finishScanReplay(id, "PERSIST_FAILED");
        }
      },
      async cancel(reason) {
        await reader.cancel(reason);
        if (replayEnabled && !persistenceHealthy) await finishScanReplay(id, "PERSIST_FAILED");
      }
    });
    return new Response(forwarded, {
      status: upstream.status,
      headers: sseHeaders
    });
  } catch {
    return new Response("event: error\ndata: {\"error\":\"Scan stream unavailable\"}\n\n", {
      status: 503,
      headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" }
    });
  }
}

const sseHeaders = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no"
};

async function transformFrame(frame: string, workerScanId: string, replayEnabled: boolean): Promise<{ frame: string; persisted: boolean }> {
  const stored = readSseEvent(frame);
  if (!stored) return { frame: `${frame}\n\n`, persisted: true };
  const safe = await sanitizeScreenshotForReplay(workerScanId, stored);
  const persisted = !replayEnabled || await appendScanReplayEvent(workerScanId, safe);
  return { frame: formatSseEvent(safe), persisted };
}
