import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { StoredScanEvent } from "@proofbase/scanner/scan-events";

const MAX_SCREENSHOT_BYTES = 1_000_000;
const BUCKET = process.env.S3_BUCKET ?? "proofbase-assets";

let cachedClient: S3Client | undefined;

function client(): S3Client {
  if (cachedClient) return cachedClient;
  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  cachedClient = new S3Client({
    region: process.env.S3_REGION ?? "us-east-1",
    ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
    ...(accessKeyId && secretAccessKey ? { credentials: { accessKeyId, secretAccessKey } } : {})
  });
  return cachedClient;
}

export async function storeScanScreenshot(scanId: string, viewport: 360 | 768 | 1440, imageData: string): Promise<string> {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(scanId)) throw new Error("Invalid scan identifier.");
  if (imageData.length > 1_400_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageData)) throw new Error("Invalid screenshot payload.");
  const body = Buffer.from(imageData, "base64");
  if (!body.length || body.length > MAX_SCREENSHOT_BYTES) throw new Error("Screenshot size exceeds the storage limit.");
  const key = scanScreenshotKey(scanId, viewport);
  await client().send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: body,
    ContentType: "image/jpeg",
    CacheControl: "public, max-age=86400, immutable"
  }));
  return `/api/scan-images/${scanId}/${viewport}`;
}

export async function loadScanScreenshot(scanId: string, viewport: 360 | 768 | 1440): Promise<Uint8Array | null> {
  const response = await client().send(new GetObjectCommand({ Bucket: BUCKET, Key: scanScreenshotKey(scanId, viewport) }));
  if (!response.Body) return null;
  const bytes = await response.Body.transformToByteArray();
  if (!bytes.byteLength || bytes.byteLength > MAX_SCREENSHOT_BYTES) return null;
  return bytes;
}

export async function sanitizeScreenshotForReplay(scanId: string, stored: StoredScanEvent): Promise<StoredScanEvent> {
  const event = stored.event;
  if (event.type !== "screenshot" || !event.imageData) return stored;
  try {
    const imageUrl = await storeScanScreenshot(scanId, event.viewport, event.imageData);
    return makeReplaySafeScreenshot(stored, imageUrl);
  } catch {
    return makeReplaySafeScreenshot(stored, null);
  }
}

export function makeReplaySafeScreenshot(stored: StoredScanEvent, imageUrl: string | null): StoredScanEvent {
  const event = stored.event;
  if (event.type !== "screenshot" || !event.imageData) return stored;
  const screenshot = imageUrl
    ? { ...event, imageUrl }
    : { ...event, status: "unavailable" as const, reason: "Screenshot storage is unavailable." };
  delete screenshot.imageData;
  if (!imageUrl) delete screenshot.imageUrl;
  return { ...stored, event: screenshot };
}

function scanScreenshotKey(scanId: string, viewport: 360 | 768 | 1440): string {
  return `scan-screenshots/${scanId}/${viewport}.jpg`;
}
