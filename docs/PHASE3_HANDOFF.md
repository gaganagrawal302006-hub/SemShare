# SemShare — Phase 3 Handoff

This document records the state of the project at the end of the Phase 3 preparation
work, so development can continue safely from another machine or Trae account.

It intentionally contains **no passwords, API keys, tokens or other secrets.**

---

## 1. Project location and stack

- **Local project path:** `D:\GaganStuff\Projects\SemShare`
- **GitHub repository:** `gaganagrawal302006-hub/SemShare` (private)
- **Package manager:** Bun (`bun.lock` is the authoritative lockfile)

**Technology stack**

- React 19 + TypeScript
- TanStack Start / TanStack Router (file-based routes under `src/routes/`)
- TanStack React Query (data fetching)
- Tailwind CSS 4 + Radix UI + Lucide React (UI)
- Vite (build/dev), Vitest (tests)
- Supabase (Auth + Postgres) via `@supabase/supabase-js` (browser client only)

**Supabase project reference:** `ayuvpxjkyhbwfhyfmnse` — **currently paused.**
See section 5 for what is blocked while it is paused.

---

## 2. Git state

- **Branch:** `main` (tracks `origin/main`)
- **Recent commits (newest first):**
  - `19ea870` — "feat: add personal account experience (dashboard, settings, account menu)"
  - `cf59570` — "chore: secure and checkpoint Phase 3 preparation"
  - `12ec0e0` — "feat: add browse page and resource detail pages" (previously pushed Phase 2 commit)

---

## 3. Completed functionality

### Phase 1 — Foundation (complete)

- Pathless layout route (`src/routes/_app.tsx`) so a shared header/footer wraps pages without
  adding a URL segment.
- Homepage at `/` (`src/routes/_app/index.tsx`) with hero search, academic hierarchy display,
  resource categories and a sortable library grid.
- Shared UI: `site-header`, `site-footer`, `site-brand`.
- Third-party branding removed from `src/routes/__root.tsx`.

### Phase 2 — Browse and resource details (complete)

- `/browse` page with search across title, description, tags, subject and unit; resource-type
  filter; and a progressive-disclosure academic filter (University → ... → Unit).
- Search and filter state persisted in URL query parameters (shareable / survives navigation).
- `/resource/$id` detail page showing metadata, academic context and contributor info, with a
  "Resource not available" state for unknown or unpublished ids.
- Homepage search and category chips deep-link into `/browse`.

### Phase 3 — Account experience (complete, frontend-side)

Added in commit `19ea870`, built on the Phase 3 auth/profile foundation:

- **Navbar account menu** (`src/components/site-header.tsx`): signed-in users get My Dashboard,
  My Profile, Account Settings and Sign out; signed-out users get Sign in and Create account. Both
  the desktop dropdown and the mobile sheet carry the same links.
- **`/dashboard`** (`src/routes/_app/dashboard.tsx`): welcome + display name, profile summary with
  email, academic information (university, college, course, branch, admission batch, semester),
  student-verification badge, contribution counts grouped by status, recently contributed
  resources, and quick links. Only the signed-in user's own data is shown.
- **`/settings`** (`src/routes/_app/settings.tsx`): account email, "send password reset link",
  profile/account shortcuts, sign out, and a separated Danger Zone.
- **Account deletion (interface only):** the Danger Zone explains the consequences, requires typing
  `DELETE` and re-entering the password (real reauthentication via Supabase Auth), then states that
  deletion is **unavailable** until a secure server-side operation exists. No deletion is performed
  and no service key is used in the browser.
- **Shared UI:** `src/components/account-page.tsx` (auth gating + page shell) and
  `src/components/verification-badge.tsx` (read-only status badge). `src/routes/_app/profile.tsx`
  was refactored onto these shared pieces.

---

## 4. Phase 3 — prepared but not verified against the database

Phase 3 wires the app to Supabase Auth (email/password) and Postgres, with graceful fallback to
bundled demo data when Supabase is unavailable.

**Prepared files (all present in the working tree):**

- `db/0001_init.sql` — schema: academic hierarchy tables, `profiles`, `resources`, `tags`,
  `resource_tags`, indexes and triggers (including `handle_new_user`).
- `db/0002_rls.sql` — Row Level Security policies plus a guard trigger that prevents a user from
  marking their own profile as verified.
- `db/0003_seed.sql` — idempotent academic taxonomy and demo resource seed.
- `src/lib/supabase.ts` — browser-only Supabase client built from public `VITE_*` env vars.
- `src/lib/auth-context.tsx` — auth/profile provider (session, profile load, profile update, sign out).
- `src/lib/auth-errors.ts` — maps Supabase auth errors to user-facing copy.
- `src/lib/resources-service.ts` — reads published resources and "my" resources, mapped to the app view model.
- `src/lib/resource-queries.ts` — React Query wrappers with demo `initialData`.
- `src/lib/academic-service.ts` — reads the academic reference tables for the cascading selectors.
- `src/components/academic-path-selects.tsx` — cascading University→...→Semester selector.
- `src/components/auth-page.tsx` — shared auth screen shell + "not connected" notice.
- Auth routes: `src/routes/_app/login.tsx`, `signup.tsx`, `forgot-password.tsx`, `reset-password.tsx`.
- Profile route: `src/routes/_app/profile.tsx`.
- `src/routes/__root.tsx` wraps children in `AuthProvider`.
- Homepage/browse/detail switched to `usePublishedResources` / `usePublishedResource`.

**Migrations status: prepared but UNAPPLIED.** `db/0001_init.sql`, `db/0002_rls.sql` and
`db/0003_seed.sql` exist in the repo and are intended to be applied through the Supabase MCP
`apply_migration` tooling once the project is resumed. They have **not** been run against the live
project.

---

## 5. Supabase-dependent work still outstanding

Because the Supabase project (`ayuvpxjkyhbwfhyfmnse`) is paused, none of the following has been
exercised against a live database:

- Applying `db/0001_init.sql`, `db/0002_rls.sql`, `db/0003_seed.sql`.
- Verifying RLS behaviour (public read of published resources, owner-only writes, profile
  self-verification guard).
- Confirming the `on_auth_user_created` trigger creates profiles on sign-up.
- End-to-end email/password sign-up, sign-in, sign-out, password reset and email confirmation.
- Reading real resources/ academic rows from Postgres (the app currently falls back to demo data).

**Google OAuth is deferred.** Email/password is the initial target.

---

## 6. Known limitations and issues

- **Demo-data fallback:** with Supabase unconfigured or unreachable, the app renders bundled sample
  resources (`src/lib/resource-data.ts`) and shows a "Sample data" notice.
- **Verification is inert:** the profile shows a verification badge, but there is no review workflow
  to move a student from `unverified` to `verified` yet (a service-role/admin action is required).
- **Self-publishing:** the RLS lets an owner set their own resource `status` (including `published`).
  There is no separate moderation step before a resource becomes public. Decide whether to add a
  `pending_review` gate before public release.
- **No file storage:** resources only carry an external URL or a file name/size; there is no upload
  or download/preview yet.
- **Ratings/votes not modelled:** the detail page shows "No ratings yet"/"—" for database-backed rows.
- **`react-refresh/only-export-components` warnings** in `src/lib/auth-context.tsx` (2 warnings,
  non-blocking; the file exports both a component and hooks).
- **Two stray untracked files** with backtick-escape names exist in the project root from an earlier
  botched shell command (`t ...--- Environment files ---` and `t ...--- Tracked environment files ---`).
  They contain only Git CRLF warnings and an unrelated `less` help screen — no secrets — and are
  deliberately **not** committed. They can be deleted once you confirm you no longer need them.
- **`package-lock.json`** is present and untracked. This project uses Bun; the npm lockfile is
  believed to be accidental and is deliberately **not** committed. Confirm before deleting.

**Account features — status:**

- Navbar account menu — **implemented** (`AccountMenu` in `src/components/site-header.tsx`):
  avatar + name with My Dashboard, My Profile, Account Settings and Sign out; signed-out users see
  Sign in / Create account. The menu only renders when a Supabase project is configured, so it is
  not visible in the current demo build, and it has not been click-tested against a live session.
- `/dashboard` personal dashboard — **implemented** (`src/routes/_app/dashboard.tsx`).
- `/settings` account settings — **implemented** (`src/routes/_app/settings.tsx`).
- Secure account deletion — **not implemented.** The Danger Zone interface exists and performs real
  reauthentication, but it performs no deletion: a secure server-side operation is still required,
  so the delete action is deliberately disabled.

---

## 7. Running the project locally

```bash
# from D:\GaganStuff\Projects\SemShare
bun install
bun dev
```

- Dev server command: `bun dev` (Vite). At the time of handoff the dev server was already running
  and responding on **http://localhost:8080** (and also on http://localhost:8081).
- `bun run build` — production build
- `bun run test` — Vitest
- `bun run lint` — ESLint

To enable real accounts/resources, create an `.env.local` (git-ignored) with:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...        # the public anon/publishable key only
# or VITE_SUPABASE_PUBLISHABLE_KEY
```

Never put a Supabase service-role key in a `VITE_*` variable — everything Vite inlines is shipped
to the browser.

---

## 8. Security restrictions in force

- Only the **public** Supabase anon/publishable key may be used in the browser (`VITE_*`). Never
  expose the service-role key.
- Environment files are git-ignored (`.env`, `.env.*`, with `!.env.example` allowed). Never commit
  secrets.
- `db/0002_rls.sql` enables Row Level Security on every application table:
  - Academic reference tables: public read, no client writes.
  - `profiles`: public read (no private data stored), users may only write their own row, and a
    trigger blocks self-verification.
  - `resources`: publicly readable only when `status = 'published'`; owners can read/write their own
    rows; unpublished rows are not publicly accessible.
  - `tags`/`resource_tags`: public read, authenticated writes gated to the owner's resources.
- Only published resources are surfaced by the public queries.

---

## 9. Recommended next steps

1. Resume the Supabase project and apply `db/0001_init.sql`, `db/0002_rls.sql`, `db/0003_seed.sql`
   (via the Supabase MCP `apply_migration`), then verify RLS and the sign-up trigger.
2. Configure `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and run through sign-up, sign-in,
   confirmation, password reset and profile editing against the live project.
3. Decide whether resource publishing needs a `pending_review` moderation gate before going public.
4. Implement secure account deletion: add a trusted server-side operation (e.g. an Edge Function
   that uses the service key) and wire the existing Danger Zone UI to it once the backend is
   restored. The `/dashboard` and `/settings` interfaces are already built.
5. Build the student-verification review workflow (service-role/admin driven).
6. Add file storage (upload/download/preview) and the ratings/votes model if still in scope.

---

## 10. Continuing from another Trae account

1. Clone the repository: `git clone https://github.com/gaganagrawal302006-hub/SemShare.git`
   (or reuse an existing local copy at `D:\GaganStuff\Projects\SemShare`).
2. `bun install`
3. Create `.env.local` with the public Supabase values (see section 7). **Do not commit it.**
4. `bun dev`, then open http://localhost:8080
5. Read this file (`docs/PHASE3_HANDOFF.md`) and the project rules in `AGENTS.md` before making
   changes.
6. Resume the Supabase project before attempting any database or auth work (section 9).

Do **not** force-push, rewrite published history, or delete branches — this repository is connected
to Lovable and history rewrites will desynchronise the Lovable project.
