# RITORA
- [x] Core web app: sign-in, trips, hours, projects, vehicles, reports.
- [x] Multi-company backend: tenants, roles, RLS, shared mutation engine, audit trail.
- [x] REST API /v1 + OpenAPI, sync push/pull, QR pairing, device credentials, PDF/CSV exports.
- [ ] Send export emails with short-lived link. Parked by the user on 2026-12-10: Mijndomein cannot create NS records, so notify.manandcam.nl cannot be delegated to Lovable there. Exports stay downloadable in the app. Revisit only if the user moves DNS hosting (e.g. to Cloudflare) or transfers the domain into Lovable.
- [ ] Rate limits for login, pairing and export (no platform primitive yet; user to confirm ad-hoc approach).
- [ ] Android app integration against /v1 (built outside this project).

## Later
- Automatic detection, approved Kia SDK integration, native in-car interface, self-hosting.
