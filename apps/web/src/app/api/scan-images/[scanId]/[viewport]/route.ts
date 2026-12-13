import { loadScanScreenshot } from "@/lib/scan-screenshot-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ scanId: string; viewport: string }> }) {
  const { scanId, viewport: rawViewport } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(scanId) || !["360", "768", "1440"].includes(rawViewport)) return new Response(null, { status: 404 });
  try {
    const image = await loadScanScreenshot(scanId, Number(rawViewport) as 360 | 768 | 1440);
    if (!image) return new Response(null, { status: 404 });
    const body = new ArrayBuffer(image.byteLength);
    new Uint8Array(body).set(image);
    return new Response(body, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox"
      }
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
