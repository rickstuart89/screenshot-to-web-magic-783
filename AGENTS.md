<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- The RITORA REST API is built into this project and served at /api/public/v1 (alias /api/v1) by one handler in src/lib/ritora/backend; docs/ritora-openapi.json is the leading contract because the iPhone app uses the same endpoints.
- The website has no data path of its own: its server functions call that same API handler in-process, so web and app share one set of rules; access and refresh tokens live only in httpOnly cookies and never reach browser code.
- RITORA data lives in the ritora_* tables of Lovable Cloud, scoped per user by row-level security; accounts are Cloud accounts created and signed in through the API endpoints only. The older tables without the ritora_ prefix are retired and must not be used.
- Keep request schemas and pure rules in src/lib/ritora/backend/schemas.ts (browser-safe, tested), database and account access in *.server.ts files beside it, contract helpers and formatting in src/lib/ritora, website data access in src/features/ritora/api.functions.ts, and presentation in src/features/ritora.
- Do not add endpoints or response fields that are not in the contract without the user asking; note gaps in docs/ritora-backend.md instead.
- Show the live connection state only on pages behind sign-in (user's choice: the public landing and sign-in pages stay free of it), and never present unavailable or invented data as if it came from the API; illustrative figures on public pages are labelled as an example.

## RITORA API
- Setting VITE_RITORA_API_BASE_URL points the website at an external server with the same contract; left empty, the built-in API is used.
- Writes carry the client trip id and the expected version; the version test is part of the database update itself, and a conflict is answered with 409 and shown to the user, never silently overwritten.
- Record ids come from the client and are stored as text, unique per user, so ids from the iPhone app keep their exact form.
- An update only changes the fields the caller sent, and audit entries are only ever added to.
- GPS distance, corrected distance and odometer readings stay separate fields, and a trip only becomes business when the user says so.
- iPhone confirmation and code consumption are atomic caller-scoped database functions; authenticated clients cannot write link rows directly, so the one-time-code rule holds outside the web API too.
- Integration keys (`rit_…`) are read-only: only routes that pass `integrationKeyAllows` accept them through `requireReader`, which runs with the server's own database access, so every read there must filter on `caller.userId`; `requireCaller` refuses keys.
- Location stays are stored whole by an idempotent PUT keyed on the client's stay id, without expected_version: the database itself ignores a copy with an older client_updated_at and refuses a move to another trip, so a late retry never reopens a stay, and it remembers removed stay ids so a retry never restores one (410); they are readable with a signed-in session only, never with an integration key.
- Removing a trip is final and needs no expected_version: the database remembers the id in `ritora_trip_deletions` however the row was removed and itself refuses any new row with that id, so creates, updates and stay writes for it answer 410; clients learn of removals through `GET /trips/deletions`, never through a field on the trip.
- Odometer corrections are administration lines per vehicle, stored whole by an idempotent PUT keyed on the client's id: they never create a trip, change a total or touch the vehicle's current reading; the database itself refuses an older `client_updated_at` (409), a move to another vehicle and any id it remembers as removed (410), and rows are only removed through `ritora_delete_odometer_correction`; a signed-in session only, never a key or an assistant.
- Access (`access_status`, `can_*`) comes only from the verified App Store subscription (its introductory period is the only new trial) or a row in the closed legacy list `ritora_account_trials`; nothing in the app grants free time. `accessNeed` alone names the calls that need it (trip-data writes `can_sync`, reports `can_export`, 402); the trigger `ritora_require_access` repeats the trip-data rule in SQL, so change both together.
- App Store purchases count only after the server itself has verified Apple's signature chain, the app's bundle id and a known product; subscription rows are written solely by the server through `ritora_apply_app_store_transaction`, never by a client, and the Apple notification route trusts nothing but that signature.

## Assistant connections (MCP)
- The MCP server is defined in src/lib/mcp (one tool per file, registered in index.ts); /mcp and its metadata route are generated by the Vite plugin and never hand-written. Tools are read-only and go through the same in-process API handler as the website, with the caller's OAuth token, so they share its rules; they do not offer location visits.
- An assistant's token (it carries a client id) is accepted only for requests the MCP tools mark themselves and that pass `assistantAllows`; `requireCaller` refuses it everywhere else, and the database's pre-request gate `ritora_assistant_gate` refuses it outside those same reads, so a new tool needs both lists extended.
- The consent page at /.lovable/oauth/consent reads and decides the request through server functions acting as the cookie session, because tokens never reach browser code; /auth returns to a validated `next` path after sign-in or sign-up so the request id survives.
- Browser-side assistant tools (WebMCP) are registered with useWebMCP in the component that owns the controls and share that component's actions; they stay out of src/lib/mcp.

## Email
- Authentication email templates live in src/lib/email-templates and are dispatched by the managed email SDK in /lovable/email/auth; keep all six actions and SDK verification intact so authentication delivery remains secure and complete.
- Export emails and password-reset emails are parked until the sender domain can be verified; do not promise an email in the interface or the API while sending is unavailable.
