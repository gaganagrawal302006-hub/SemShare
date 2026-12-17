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

- **Generated files.** Do not edit files whose headers say they are automatically
  generated, including `src/routeTree.gen.ts`.
- **Secrets.** Never commit `.env` files, service-role keys, access tokens, or
  other secrets. Browser-exposed `VITE_*` variables must contain public values only.
- **Database.** SQL changes are versioned in `db/`. Review migrations, RLS,
  storage policies and any required deployment order before changing them.
- **Authentication and storage.** Preserve Supabase authentication, ownership
  checks, and least-privilege policies when changing resource or profile flows.
<!-- LOVABLE:END -->

## Application conventions

- Resource workflows use the Supabase-backed services in `src/lib/resources-service.ts`
  and React Query hooks in `src/lib/resource-queries.ts`. Do not replace these with
  mock in-memory state.
- Keep shared resource types and view-model helpers in `src/lib/resource-data.ts`.
- Keep browse filtering and sorting helpers in `src/lib/resource-query.ts`.
- Keep route files under `src/routes/`; regenerate `src/routeTree.gen.ts` through
  the TanStack Router/Vite build rather than editing it manually.
- The primary production target is Vercel and uses Nitro. Cloudflare is an
  optional separate build target selected with `--mode cloudflare`.
- Before pushing changes, inspect the diff, run lint/tests/build, and never
  force-push or overwrite another branch's work.
