# SemShare

SemShare is a curriculum-aware study-material library for college students. Students can discover and share notes, previous-year papers, assignments, practical material and learning links organized by university, college, course, branch, semester and subject.

## Stack

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite, Tailwind CSS and Nitro for the Vercel deployment
- Supabase Auth, Postgres and Storage
- Vitest and Testing Library

## Local development

Use Node.js 20 or newer and npm.

```bash
git clone https://github.com/gaganagrawal302006-hub/SemShare.git
cd SemShare
npm install
```

Copy `.env.example` to `.env.local` and set the public Supabase values:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`)

These Vite variables are exposed to the browser. Never put a Supabase service-role key or any other secret in a `VITE_*` variable.

Start the development server:

```bash
npm run dev
```

Run checks:

```bash
npm run lint
npm test
npm run build
```

## Deployment

The primary production host is Vercel. The default `npm run build` uses the Nitro adapter expected by the Vercel TanStack Start deployment.

Cloudflare Workers is retained as an optional secondary target:

```bash
npm run deploy:cloudflare
```

That command selects the Cloudflare Vite plugin explicitly and deploys with Wrangler. Do not use the Cloudflare build mode for Vercel deployments.

## Resource publishing

The upload page supports saving a resource as a private draft or publishing it immediately. Published resources are discoverable in the library; drafts remain private to their owner. Resource files are stored in the configured Supabase Storage bucket, with database access controlled by the project's policies.

Database SQL changes are versioned under `db/`. Review migrations and the corresponding RLS/storage policies carefully before applying them to the live Supabase project.
