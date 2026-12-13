# ADR 0005: Live scan events and pinned public fetches

## Status

Accepted for the current scan worker increment.

## Decision

- The worker owns scan execution and emits the shared `ScanEvent` contract. The web app proxies Server-Sent Events, persists typed event frames in PostgreSQL, and gives the initiating browser a short-lived, HTTP-only cookie scoped to that scan.
- Unverified-site checks remain passive. The worker fetches one submitted page, runs the existing HTML/header rules, and marks browser rendering and multi-page crawling as skipped until those capabilities are installed.
- Resolve every initial and redirected hostname, reject non-public addresses, and pin the outbound HTTP(S) connection to an address that passed the SSRF check. This prevents a second DNS lookup during connection from rebinding the host to an internal address.
- Retain active job state in worker memory for up to 15 minutes so an open scan page can reconnect. PostgreSQL event rows survive worker restarts and the finished report can play the latest replay in about 20 seconds.
- Keep the worker off host-published ports and give it no database URL or platform credentials. In production it accepts control requests only from private service-network addresses; per-scan tokens guard results and event access.

## Consequences

- Local live scans require both `pnpm dev` and `pnpm dev:worker`, or the Docker Compose stack.
- Production must set `WORKER_URL`, provide PostgreSQL, and apply migrations before accepting scans.
- Worker restart loses active job state and final result payloads. Persisted events remain available, but an unfinished report cannot be recovered until jobs/results are stored durably.
