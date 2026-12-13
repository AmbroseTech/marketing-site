# ADR 0001: Proofbase Monorepo, Passive-First Scanning, and Admin Oversight

- **Status**: Accepted
- **Date**: 2026-12-13

## Context
Proofbase needs a fast, Africa-first web platform with passive-only scanning on unverified sites, honest valuation ranges, Pesapal-only platform fees (no user escrow), and comprehensive admin oversight for `ambroseabaasa1@gmail.com`.

## Decisions
1. **Monorepo with pure domain packages**: `packages/scanner`, `packages/valuation`, and `packages/ranking` are pure TypeScript modules with >=80% unit test coverage, independent of web frameworks.
2. **Zero-config local fallback + Prisma PostgreSQL schema**: `packages/db` defines the complete production PostgreSQL schema and seed script, while `apps/web` also includes an in-memory seeded store so local previews, CI, and `/admin` work immediately even before PostgreSQL is provisioned.
3. **Strict Admin Access Control**: `/admin` and `/api/admin/*` enforce signed httpOnly session cookies and verify both `role === "ADMIN"` and membership in `ADMIN_EMAILS` (defaulting to `ambroseabaasa1@gmail.com`). Every admin mutation writes to `AuditLog`.
4. **Provider-agnostic Docker + GHCR CI/CD**: Multi-stage non-root Dockerfiles for `web` and `worker` with `/healthz` checks, GitHub Actions CI for lint/typecheck/coverage/build/Docker, and GHCR CD with staging smoke test and manual production approval.
