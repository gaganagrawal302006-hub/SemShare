-- SemShare — Phase 4: require an authenticated session for every read.
--
-- PREPARED ONLY — NOT APPLIED. Apply with the Supabase MCP `apply_migration`
-- tool (suggested name: sem_share_require_authenticated_reads) after
-- db/0002_rls.sql, once approved.
--
-- Why: SemShare no longer offers guest access. Every product surface (browse,
-- search, resource details, downloads, uploads, voting, comments, dashboard,
-- profile, settings) requires a session, so the database must stop serving the
-- library to the `anon` role. The app's route guard only decides what renders;
-- these policies are the enforcement layer, and they are what an unauthenticated
-- caller hits when it talks to PostgREST directly.
--
-- What changes (reads only):
--   * published resources: no longer readable by `anon`; signed-in users keep it
--   * profiles: readable by signed-in users only — resource cards embed
--     `profiles(display_name)`, so it cannot be narrowed to the caller's own row
--   * academic reference tables, tags and resource_tags: signed-in users only
-- Write policies are untouched: they were already `to authenticated`.
--
-- Nothing here drops or rewrites data, and running it twice is safe.

-- ---------------------------------------------------------------------------
-- Resources: the published library requires a session
-- ---------------------------------------------------------------------------

drop policy if exists "Published resources are publicly readable" on public.resources;
drop policy if exists "Published resources are readable by signed-in users" on public.resources;
create policy "Published resources are readable by signed-in users"
  on public.resources for select to authenticated
  using (status = 'published');

-- ---------------------------------------------------------------------------
-- Profiles: signed-in read only
-- ---------------------------------------------------------------------------

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
drop policy if exists "Profiles are viewable by signed-in users" on public.profiles;
create policy "Profiles are viewable by signed-in users"
  on public.profiles for select to authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- Academic reference data: signed-in read only
-- ---------------------------------------------------------------------------

do $$
declare
  reference_table text;
begin
  foreach reference_table in array array[
    'universities',
    'colleges',
    'courses',
    'branches',
    'schemes',
    'admission_batches',
    'semesters',
    'subjects',
    'units'
  ]
  loop
    execute format(
      'drop policy if exists "Academic reference data is readable by everyone" on public.%I',
      reference_table
    );
    execute format(
      'drop policy if exists "Academic reference data is readable by signed-in users" on public.%I',
      reference_table
    );
    execute format(
      'create policy "Academic reference data is readable by signed-in users"'
      ' on public.%I for select to authenticated using (true)',
      reference_table
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- Tags: signed-in read only
-- ---------------------------------------------------------------------------

drop policy if exists "Tags are readable by everyone" on public.tags;
drop policy if exists "Tags are readable by signed-in users" on public.tags;
create policy "Tags are readable by signed-in users"
  on public.tags for select to authenticated
  using (true);

drop policy if exists "Resource tags are readable by everyone" on public.resource_tags;
drop policy if exists "Resource tags are readable by signed-in users" on public.resource_tags;
create policy "Resource tags are readable by signed-in users"
  on public.resource_tags for select to authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- Verification — every row below should read `authenticated` and nothing else.
-- Run after applying; `anon` must not appear against any of these tables.
-- ---------------------------------------------------------------------------

-- select tablename, policyname, roles
-- from pg_policies
-- where schemaname = 'public' and cmd = 'SELECT'
-- order by tablename, policyname;
