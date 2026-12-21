# Proofbase handoff

## Current state

Proofbase is an existing pnpm monorepo with a Next.js web app, a Node scan worker, shared scanner, ranking, valuation, database, and UI packages. Current working changes add an optional guarded Playwright rendering stage that captures 360, 768, and 1440 px views, reports browser layout and request findings, and sends typed screenshot events. The web stream proxy stores screenshots in S3-compatible storage and the scan room, replay, and report can display them. Chromium or object-storage failures are reported as unavailable instead of failing the scan.

The wider repository already contains the public scan/report flow, report insights, ranking and valuation modules, admin screens and feature flag previews, and the wave-field UI. Demo data is development-only. Organic rankings are data-based; boosts use featured placements. MTN and Airtel mobile money are not included. Pesapal remains configured for the platform's own fees, but the repository README describes its current checkout/IPN path as a development simulator and production-disabled.

`.env`, `.env.*`, and local environment files are ignored; `.env.example` remains trackable. No actual `.env` file is tracked.

## Validation run

- `pnpm lint` - passed.
- `pnpm test` - passed: 49 tests across 17 files.
- `pnpm build` - passed, including the optimized Next.js build.
- `git diff --check` - passed.

GitHub CI also runs frozen-lockfile install, lint, typecheck, coverage tests, and the production build. Its Compose job builds the web and worker images, starts PostgreSQL, Redis, and the S3-compatible object store, scans `https://example.com/` with the container's Chromium, then reads all three stored screenshots through the web API. CD publishes the CI-verified web and worker images to GHCR after a successful `main` CI run. No staging or production host is configured, so CD does not deploy the application.

The earlier local checks above did not validate Chromium, S3 screenshot persistence, or Docker Compose. The GitHub Compose smoke test now covers those paths. External Google OAuth and a real Pesapal transaction remain untested.

## Unfinished and limitations

- Scans and job state are still process-local. The worker scans the submitted page; full sitemap crawling, Lighthouse, axe, ZAP, open traffic data, and the complete five-minute queued pipeline are not implemented.
- The worker Docker image installs Debian Chromium. The GitHub Compose smoke test verifies all three viewport captures and reads the persisted JPEGs back. Other deployment images must also include a compatible Chromium binary; the worker reports browser checks as unavailable if Chromium cannot launch.
- Screenshot persistence needs a reachable S3-compatible endpoint and a pre-created `S3_BUCKET`. In Compose, configure the endpoint using the MinIO service hostname rather than `localhost` from inside the web container.
- The README documents the current in-memory application store and development-only auth/Pesapal simulators. Persistent production account/report/payment storage, verified OAuth and server-side Pesapal status validation remain unfinished.
- Feature flag storage and cross-server Redis propagation are not connected to a persistent runtime store. The chat, voice, call, attachment and push features remain off by default and are not a production-ready communications system.
- Local model integration, full marketplace workflows, live calls, media scanning, production deployment checks, and broader accessibility/performance acceptance work remain unfinished.

## Run locally

Requirements: Node.js 20 or later, pnpm 10, and PostgreSQL/Redis for the configured local environment. Docker Compose can start the full local stack if Docker is installed and running.

PowerShell setup:

```powershell
Copy-Item .env.example .env
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
```

Start the web app and worker in separate terminals:

```powershell
pnpm dev
```

```powershell
pnpm dev:worker
```

Or start the Compose stack with `make up` and stop it with `make down`. The S3/MinIO bucket and Chromium runtime may need the configuration described above for screenshot captures to persist and render.

Useful checks:

```powershell
pnpm lint
pnpm test
pnpm build
```

Keep real credentials in the ignored `.env` file or a secrets manager. `.env.example` contains placeholders only.
