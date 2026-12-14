-- SemShare — Phase 3 Row Level Security.
--
-- Apply with the Supabase MCP `apply_migration` tool (name: sem_share_rls),
-- after db/0001_init.sql.
--
-- Model:
--   * Academic reference tables are read-only to everyone; only the service role
--     (migrations, seed scripts) can write them.
--   * profiles are publicly readable, but hold no private account data; users may
--     only write their own row.
--   * resources are publicly readable only when published; owners can read and
--     write their own rows in any status.

-- ---------------------------------------------------------------------------
-- Academic reference data: public read, no client writes
-- ---------------------------------------------------------------------------

alter table public.universities enable row level security;
alter table public.colleges enable row level security;
alter table public.courses enable row level security;
alter table public.branches enable row level security;
alter table public.schemes enable row level security;
alter table public.admission_batches enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.units enable row level security;

drop policy if exists "Academic reference data is readable by everyone" on public.universities;
create policy "Academic reference data is readable by everyone"
  on public.universities for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.colleges;
create policy "Academic reference data is readable by everyone"
  on public.colleges for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.courses;
create policy "Academic reference data is readable by everyone"
  on public.courses for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.branches;
create policy "Academic reference data is readable by everyone"
  on public.branches for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.schemes;
create policy "Academic reference data is readable by everyone"
  on public.schemes for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.admission_batches;
create policy "Academic reference data is readable by everyone"
  on public.admission_batches for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.semesters;
create policy "Academic reference data is readable by everyone"
  on public.semesters for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.subjects;
create policy "Academic reference data is readable by everyone"
  on public.subjects for select using (true);

drop policy if exists "Academic reference data is readable by everyone" on public.units;
create policy "Academic reference data is readable by everyone"
  on public.units for select using (true);

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Student verification is an administrative decision, not a self-service one.
-- The update policy above lets a user write every column of their own row, so a
-- trigger restores the verification fields on insert (forcing 'unverified') and
-- update unless the request is made with the service role (migrations / admin
-- tooling). Without this a student could mark themselves verified.
create or replace function public.protect_profile_verification()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
    new.verified_at := null;
  else
    new.verification_status := old.verification_status;
    new.verified_at := old.verified_at;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_verification on public.profiles;
create trigger profiles_protect_verification
  before insert or update on public.profiles
  for each row execute function public.protect_profile_verification();

-- ---------------------------------------------------------------------------
-- Resources
-- ---------------------------------------------------------------------------

alter table public.resources enable row level security;

-- Published resources are visible to signed-out and signed-in visitors alike.
drop policy if exists "Published resources are publicly readable" on public.resources;
create policy "Published resources are publicly readable"
  on public.resources for select
  using (status = 'published');

-- Owners can always read their own resources, whatever the status.
drop policy if exists "Owners can read their own resources" on public.resources;
create policy "Owners can read their own resources"
  on public.resources for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Owners can create resources" on public.resources;
create policy "Owners can create resources"
  on public.resources for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can update their own resources" on public.resources;
create policy "Owners can update their own resources"
  on public.resources for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete their own resources" on public.resources;
create policy "Owners can delete their own resources"
  on public.resources for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------

alter table public.tags enable row level security;
alter table public.resource_tags enable row level security;

drop policy if exists "Tags are readable by everyone" on public.tags;
create policy "Tags are readable by everyone"
  on public.tags for select using (true);

drop policy if exists "Signed-in users can create tags" on public.tags;
create policy "Signed-in users can create tags"
  on public.tags for insert to authenticated
  with check (true);

drop policy if exists "Resource tags are readable by everyone" on public.resource_tags;
create policy "Resource tags are readable by everyone"
  on public.resource_tags for select using (true);

drop policy if exists "Owners can tag their own resources" on public.resource_tags;
create policy "Owners can tag their own resources"
  on public.resource_tags for insert to authenticated
  with check (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Owners can untag their own resources" on public.resource_tags;
create policy "Owners can untag their own resources"
  on public.resource_tags for delete to authenticated
  using (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = (select auth.uid())
    )
  );
