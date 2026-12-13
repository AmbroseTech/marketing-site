CREATE TABLE "ScanReplay" (
  "id" TEXT NOT NULL,
  "worker_scan_id" TEXT NOT NULL,
  "site_slug" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'RUNNING',
  "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finished_at" TIMESTAMP(3),
  CONSTRAINT "ScanReplay_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ScanReplayEvent" (
  "id" TEXT NOT NULL,
  "replay_id" TEXT NOT NULL,
  "sequence" INTEGER NOT NULL,
  "emitted_at" TIMESTAMP(3) NOT NULL,
  "event" JSONB NOT NULL,
  CONSTRAINT "ScanReplayEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ScanReplayEvent_replay_id_fkey" FOREIGN KEY ("replay_id") REFERENCES "ScanReplay"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ScanReplay_worker_scan_id_key" ON "ScanReplay"("worker_scan_id");
CREATE INDEX "ScanReplay_site_slug_started_at_idx" ON "ScanReplay"("site_slug", "started_at");
CREATE INDEX "ScanReplay_status_started_at_idx" ON "ScanReplay"("status", "started_at");
CREATE UNIQUE INDEX "ScanReplayEvent_replay_id_sequence_key" ON "ScanReplayEvent"("replay_id", "sequence");
