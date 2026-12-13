import { parseStoredScanEvent, type StoredScanEvent } from "@proofbase/scanner/scan-events";

export function readSseEvent(frame: string): StoredScanEvent | null {
  const data = frame.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
  if (!data) return null;
  try { return parseStoredScanEvent(JSON.parse(data)); } catch { return null; }
}

export function formatSseEvent(event: StoredScanEvent): string {
  return `id: ${event.id}\ndata: ${JSON.stringify(event)}\n\n`;
}
