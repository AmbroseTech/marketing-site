# ADR 0005: Live scan events and pinned public fetches

## Status

Accepted for the current scan worker increment.

## Decision

- The worker owns scan execution and emits the shared `ScanEvent` contract. The web app proxies Server-Sent Events and gives the initiating browser a short-lived, HTTP-only cookie scoped to that scan.
- Unverified-site checks remain passive. The worker fetches one submitted page, runs the existing HTML/header rules, and marks browser rendering and multi-page crawling as skipped until those capabilities are installed.
- Resolve every initial and redirected hostname, reject non-public addresses, and pin the outbound HTTP(S) connection to an address that passed the SSRF check. This prevents a second DNS lookup during connection from rebinding the host to an internal address.
- Retain event history in worker memory for up to 15 minutes so an open scan page can reconnect. A database-backed event log and finished-report replay are deferred; the UI does not present them as available.

## Consequences

- Local live scans require both `pnpm dev` and `pnpm dev:worker`, or the Docker Compose stack.
- Production must set `WORKER_URL` and a strong `WORKER_API_TOKEN`.
- Worker restart loses its in-memory events and results. Production rollout requires durable scan/job storage before promising replay or multi-worker availability.
