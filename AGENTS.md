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

## Fleet dashboard
- Apps Script webhook is called only from server functions in src/lib/fleet.functions.ts — avoids browser CORS/redirect issues with script.google.com.
- Sheet rows keep their original sheet index as `Vehicle.id` so edits map back to the right raw row.
- "Controle Manual" tab is intentionally browser-local (localStorage) per the user's spec; it never writes to the sheet.
- getFleet is a POST server fn with no-store + cache-buster — GET responses were cached, so "Atualizar agora" showed stale data.
- KM pendente/concluído marks are browser-local (localStorage, keyed by placa + date) and reset to pendente on a new day.
- Access: Google sign-in only; a user may enter only if their email is in public.authorized_emails (admin-managed), synced by triggers into public.user_roles — keeps roles out of user-editable data.
- Dashboard lives under src/routes/_authenticated/ (ssr:false gate); fleet server functions require requireSupabaseAuth + a user_roles row.
