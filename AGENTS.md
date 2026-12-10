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
- Build the core web MVP first; native mobile, native Pleos, automation and NAS deployment remain separate phases because browser foreground GPS cannot guarantee background detection.
- Keep domain validation and GPS distance logic in browser-safe modules, data access in authenticated server functions, and presentation in shared feature components so later clients can reuse the core.
- Store private records with owner-scoped RLS and database audit triggers; never seed fabricated private trips or vehicle signals.
- Public home shows an empty dashboard with sign-in actions; named private pages use the authenticated layout and loader-backed query data.

## RITORA backend
- Every trip and vehicle write (web, /v1 API, car app) goes through the database functions apply_mutation/apply_device_mutation, so idempotency, revisions, validation and audit live in one place.
- Tenant comes from membership on the server (tenant_members), never from client input; roles OWNER/EDITOR/VIEWER map to permissions in src/lib/ritora/rules.ts.
- Trips and vehicles are never hard-deleted; deletes set deleted_at/archived_at with a reason, and trip_audit_events is append-only.
- The public REST API is one catch-all route at src/routes/api/public/v1/$.ts; each branch authenticates (user token or rtd_ device credential) except pairing endpoints guarded by challenge + poll secret.
- Device credentials and pairing codes are stored only as SHA-256 hashes and returned once.
- The OpenAPI spec in src/lib/ritora/openapi.json must be updated with every API change.

## Email
- Export emails go through the scaffolded sendTemplateEmail helper from requestExport in core.server.ts (template export-ready); email failures never fail the export itself, they only set email_status.
