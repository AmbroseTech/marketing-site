import { prisma, Prisma } from "@proofbase/db";
import { parseStoredScanEvent, type StoredScanEvent } from "@proofbase/scanner/scan-events";

export type ReplayTerminalStatus = "COMPLETED" | "FAILED" | "CANCELLED" | "PERSIST_FAILED";

export async function createScanReplay(workerScanId: string, siteSlug: string): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  try {
    await prisma.scanReplay.create({ data: { workerScanId, siteSlug, status: "RUNNING" } });
    return true;
  } catch {
    console.warn("Scan replay could not be initialized.");
    return false;
  }
}

export async function hasScanReplay(workerScanId: string): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  try {
    return Boolean(await prisma.scanReplay.findUnique({ where: { workerScanId }, select: { id: true } }));
  } catch {
    return false;
  }
}

export async function appendScanReplayEvent(workerScanId: string, stored: StoredScanEvent): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  try {
    const replay = await prisma.scanReplay.findUnique({ where: { workerScanId }, select: { id: true } });
    if (!replay) return false;
    const eventJson = stored.event as Prisma.InputJsonValue;
    await prisma.scanReplayEvent.upsert({
      where: { replayId_sequence: { replayId: replay.id, sequence: stored.id } },
      create: { replayId: replay.id, sequence: stored.id, emittedAt: new Date(stored.emittedAt), event: eventJson },
      update: {}
    });
    if (stored.event.type === "scan_done") {
      await prisma.scanReplay.updateMany({
        where: { id: replay.id, status: { not: "PERSIST_FAILED" } },
        data: {
          status: stored.event.status === "completed" ? "COMPLETED" : stored.event.status.toUpperCase(),
          finishedAt: new Date(stored.emittedAt)
        }
      });
    }
    return true;
  } catch {
    console.warn("A scan replay event could not be persisted.");
    return false;
  }
}

export async function finishScanReplay(workerScanId: string, status: ReplayTerminalStatus, siteSlug?: string): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  try {
    await prisma.scanReplay.updateMany({
      where: { workerScanId, status: { not: "PERSIST_FAILED" } },
      data: { status, finishedAt: new Date(), ...(siteSlug ? { siteSlug } : {}) }
    });
  } catch {
    // The event stream remains usable when the optional local database is down.
  }
}

export async function getScanReplayForSite(siteSlug: string): Promise<StoredScanEvent[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const replay = await prisma.scanReplay.findFirst({
      where: { siteSlug, events: { some: {} } },
      orderBy: { startedAt: "desc" },
      include: { events: { orderBy: { sequence: "asc" }, take: 500 } }
    });
    return replay ? parseReplayRows(replay.events) : [];
  } catch {
    return [];
  }
}

export async function getScanReplayForJob(workerScanId: string, afterSequence = 0): Promise<StoredScanEvent[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const replay = await prisma.scanReplay.findUnique({
      where: { workerScanId },
      include: { events: { where: { sequence: { gt: afterSequence } }, orderBy: { sequence: "asc" }, take: 500 } }
    });
    return replay ? parseReplayRows(replay.events) : [];
  } catch {
    return [];
  }
}

function parseReplayRows(rows: Array<{ sequence: number; emittedAt: Date; event: Prisma.JsonValue }>): StoredScanEvent[] {
  return rows.flatMap((row) => {
    const event = parseStoredScanEvent({ id: row.sequence, emittedAt: row.emittedAt.toISOString(), event: row.event });
    return event ? [event] : [];
  });
}
