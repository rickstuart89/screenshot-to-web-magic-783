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
- The website is a thin client for the separate RITORA REST API and keeps no RITORA data of its own; do not add a second database or store trips, vehicles or accounts in Lovable Cloud.
- Every API call goes through a server function that proxies to the API base address; access and refresh tokens live only in httpOnly cookies and never reach browser code.
- Keep contract helpers and formatting in browser-safe modules under src/lib/ritora, data access in src/features/ritora/api.functions.ts, and presentation in src/features/ritora.
- Show the live API connection state on every page, and never present unavailable or invented data as if it came from the API.

## RITORA API
- The API base address comes from VITE_RITORA_API_BASE_URL, so the same build can point at another server.
- Writes carry the client trip UUID and the expected version; a version conflict is shown to the user and never silently overwritten.
- GPS distance, corrected distance and odometer readings stay separate fields, and a trip only becomes business when the user says so.

## Email
- Export emails are parked until the sender domain can be verified; do not promise an email in the interface while sending is unavailable.
