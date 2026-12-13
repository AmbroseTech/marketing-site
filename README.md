# Proofbase (`AmbroseTech/marketing-site`)

Site scanner, category ranking platform, founder marketplace (For Sale, Co-founders, Hiring), Pesapal boost system, and full Admin Command Center for `ambroseabaasa1@gmail.com`.

## Architecture

Monorepo managed with `pnpm` workspaces:
- `apps/web` — Next.js 15 App Router web app, public reports, leaderboards, boards, owner dashboard, and `/admin` command center.
- `apps/worker` — Standalone passive scan worker service with SSRF protection and `/healthz`.
- `packages/scanner` — URL normalizer, SSRF guard, passive scan modules, weighted scorer, and top-20 fix ranker.
- `packages/valuation` — Pure valuation & active-user range estimator with confidence levels and honest disclaimers.
- `packages/ranking` — Pluggable TF-IDF category classifier and verified-first category ranking engine.
- `packages/db` — Prisma PostgreSQL schema (all core entities + audit logs + feature flags) and seed script.
- `packages/ui` — Shared glassmorphism UI components, a deferred WebGL wave field, Embla slideshows, Nori the original scan-bot, and accessible workflow diagrams (`GlassCard`, `ScoreRing`, `StatusPill`, `WaveField`).
- `infra/` — Multi-stage non-root Dockerfiles and Compose stacks.

## Admin Dashboard (`/admin`)

- Restricted to `ambroseabaasa1@gmail.com` (configurable via `ADMIN_EMAILS` env var).
- Provides real-time visibility and live controls over:
  - Platform KPIs (sites, verified owners, scans, listings, boosts, Pesapal USD/UGX revenue, open abuse reports, users)
  - Live Activity & immutable Audit Log stream
  - Scan Queue health and recent scan jobs
  - Sites & Users management (pause/activate, verify/revoke)
  - Marketplace overview (For Sale, Co-founder, Hiring listings, offers, applicant pipeline)
  - Moderation queue & abuse reports (resolve, dismiss, pause target + halt boosts)
  - Pesapal payments ledger & live Boost Tier editor ($3–$200 without redeploy)
  - Category manager & Feature Flags board

## Quick Start

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm test:coverage
pnpm dev
```

Or run the full stack with Docker:
```bash
make up
```
## Preview boundaries

- Sample users, sites, rankings, listings, and payments are available only in development and tests. Production starts with empty data.
- The web scan route currently uses a sample page snapshot; the live worker is not connected. Production scans are disabled until this is wired.
- Email sign-in and the Pesapal IPN handler are development simulators. Production requests are disabled until verified auth and server-side Pesapal status checks are connected.
- The current app store is in-memory. Use a persistent database integration before storing production accounts, reports, or payment records.

## UI and legal previews

- Visit `/effects` to preview the background waves. The footer Effects control saves High, Low, or Off in local storage; Auto follows device and motion preferences. `proofbase:ripple` is the event for scan, message, and boost moments.
- The home page shows the five-step onboarding slideshow. Nori and the scan pipeline diagram appear in onboarding, empty, error, and demo states; their motion stops for reduced-motion users.
- Reports now include deterministic archetypes and site DNA, rule-based fix-to-value scenarios, a buyer-readiness checklist, peer radar, tone and fix-plan controls, evidence links, and generated square/wide SVG share cards. Screenshot-based first-impression checks and scan replay show an explicit unavailable state until screenshot/event data is stored.
- Chat, attachments, voice notes, calls, and push flags are seeded off. Admins can manage modes at `/admin/features`; `FEATURE_CHAT=false` and related `FEATURE_*` environment overrides force a feature off. Browser controls refresh decisions every 2.5 seconds. The current preview store is process-local, so cross-server Redis pub/sub and persistent flag reads are not active until the runtime storage layer is connected.
- `/terms` and `/privacy` are plain-language drafts for legal review. Pesapal is named as processor for Proofbase's own fees. User-to-user sale funds remain outside Proofbase.
