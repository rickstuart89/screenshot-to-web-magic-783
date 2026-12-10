# RITORA backend

Central source for shared RITORA data. The web app and the Android automotive app use the same rules: every trip/vehicle write goes through the database function `apply_mutation` / `apply_device_mutation` (idempotency, revisions, validation, audit).

## Parts
- Database migrations: `drizzle/migrations/0002_ritora_tenants_sync.sql` and later.
- REST API v1: `src/routes/api/public/v1/$.ts`, logic in `src/lib/ritora/core.server.ts`, shared rules in `src/lib/ritora/rules.ts`.
- OpenAPI: `src/lib/ritora/openapi.json`, served at `GET /api/public/v1/openapi.json`.
- Web: `/bedrijf` (members, roles, devices, exports) and `/koppelen?c=...` (QR pairing approval).
- Example environment: `.env.example` (no secrets).

## Authentication
- Users: `Authorization: Bearer <access token>`; with several companies also `X-Tenant-Id`. The tenant is always checked against membership on the server.
- Devices: `Authorization: Bearer rtd_...` received once after pairing. Stored as SHA-256 hash only; rotate with `POST /devices/me/rotate`, revoke with `DELETE /devices/me` or from the web.

## Pairing flow
1. Car: `POST /pairing/challenges` -> QR payload (URL with one-time challenge only), manual code, `poll_secret`, 5 min expiry.
2. OWNER opens the QR link or types the code at `/bedrijf`, checks device + company, approves.
3. Car polls `GET /pairing/challenges/{id}` (header `X-Poll-Secret`), shows company/vehicle, and when parked calls `POST /pairing/challenges/{id}/confirm` with `parked: true` -> device credential (once).
Challenges are single-use, expire after 5 minutes, and lock after 5 wrong poll secrets.

## Offline sync
- `POST /sync/push`: up to 100 mutations, each with client UUID `mutation_id`, `idempotency_key`, and `base_revision` for updates/deletes. A retried key returns the stored result (`replayed: true`); a stale revision returns `conflict` with the current server record. Never last-write-wins.
- `GET /sync/pull?cursor=N`: vehicles and trips changed after cursor N, ordered, with `next_cursor` and `has_more`. Sync interval of ~15 min is best effort.

## Corrections and audit
Completed trips can only change with a correction reason; deletes are soft (`deleted_at` / `archived_at`). `trip_audit_events` keeps before/after, user or device, time and reason, and cannot be edited or deleted.

## Exports
`POST /exports` (any role) generates PDF/CSV server-side into private storage and records requester, period and vehicles. `GET /exports/{id}` returns a 15-minute download link. Reports list missing data and distance sources and state that they do not guarantee fiscal compliance. Export emails are sent from notify.manandcam.nl with a 24-hour signed link; email_status is sent, suppressed or failed.

## Known gaps
- No generic rate limiting (platform has no primitive yet); pairing is protected by short expiry, single use and attempt caps.
- Export emails not yet sent.
- Live GPS trip control in the web (start/pause/stop) writes directly under the same RLS, revision and audit triggers, not via `apply_mutation`.
