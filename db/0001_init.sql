-- SemShare — Phase 3 core schema.
--
-- Apply with the Supabase MCP `apply_migration` tool (name: sem_share_init).
-- These files intentionally live in db/ rather than supabase/migrations/: this
-- project's database is a user-managed Supabase project and the Lovable-managed
-- migration folders must not be edited by hand.
--
-- The academic hierarchy is modelled as a chain of reference tables:
--   universities -> colleges -> courses -> branches -> schemes -> admission_batches
--   subjects(branch, semester) -> units
-- Public-facing rows (profiles, resources) point at those reference rows by id.

-- ---------------------------------------------------------------------------
-- Enumerations
-- ---------------------------------------------------------------------------

do $$
begin
  create type public.resource_type as enum (
    'notes',
    'pyq',
    'assignment',
    'practical_material',
    'youtube',
    'other'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.resource_status as enum (
    'draft',
    'pending_review',
    'published',
    'unpublished'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.verification_status as enum (
    'unverified',
    'pending',
    'verified',
    'rejected'
  );
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Academic hierarchy
-- ---------------------------------------------------------------------------

create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text,
  created_at timestamptz not null default now(),
  constraint universities_name_key unique (name),
  constraint universities_name_length check (char_length(name) between 2 and 160)
);

create table if not exists public.colleges (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint colleges_university_name_key unique (university_id, name),
  constraint colleges_name_length check (char_length(name) between 2 and 160)
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint courses_college_name_key unique (college_id, name),
  constraint courses_name_length check (char_length(name) between 2 and 160)
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint branches_course_name_key unique (course_id, name),
  constraint branches_name_length check (char_length(name) between 2 and 160)
);

create table if not exists public.schemes (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint schemes_branch_name_key unique (branch_id, name),
  constraint schemes_name_length check (char_length(name) between 2 and 80)
);

create table if not exists public.admission_batches (
  id uuid primary key default gen_random_uuid(),
  scheme_id uuid not null references public.schemes (id) on delete cascade,
  label text not null,
  start_year smallint,
  end_year smallint,
  created_at timestamptz not null default now(),
  constraint admission_batches_scheme_label_key unique (scheme_id, label),
  constraint admission_batches_label_length check (char_length(label) between 2 and 40),
  constraint admission_batches_year_order check (
    start_year is null or end_year is null or end_year >= start_year
  )
);

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  number smallint not null,
  label text not null,
  created_at timestamptz not null default now(),
  constraint semesters_number_key unique (number),
  constraint semesters_number_range check (number between 1 and 12),
  constraint semesters_label_length check (char_length(label) between 2 and 40)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches (id) on delete cascade,
  semester_id uuid not null references public.semesters (id) on delete restrict,
  name text not null,
  code text,
  created_at timestamptz not null default now(),
  constraint subjects_branch_semester_name_key unique (branch_id, semester_id, name),
  constraint subjects_name_length check (char_length(name) between 2 and 160)
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  number smallint not null,
  title text not null,
  created_at timestamptz not null default now(),
  constraint units_subject_number_key unique (subject_id, number),
  constraint units_number_positive check (number >= 1),
  constraint units_title_length check (char_length(title) between 1 and 160)
);

-- ---------------------------------------------------------------------------
-- Profiles (one row per auth user)
--
-- Deliberately holds no email, phone or credential data: those stay in
-- auth.users and are never copied here, so this table can be read by everyone
-- without exposing private account information.
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'New member',
  avatar_url text,
  university_id uuid references public.universities (id) on delete set null,
  college_id uuid references public.colleges (id) on delete set null,
  course_id uuid references public.courses (id) on delete set null,
  branch_id uuid references public.branches (id) on delete set null,
  batch_id uuid references public.admission_batches (id) on delete set null,
  semester_id uuid references public.semesters (id) on delete set null,
  verification_status public.verification_status not null default 'unverified',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 80)
);

-- ---------------------------------------------------------------------------
-- Resources
-- ---------------------------------------------------------------------------

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  -- Points at public.profiles (which itself references auth.users), so PostgREST
  -- can embed the contributor's public display name. Null only for seeded or
  -- imported content that has no account owner yet.
  owner_id uuid references public.profiles (id) on delete set null,
  title text not null,
  description text not null default '',
  resource_type public.resource_type not null,
  status public.resource_status not null default 'draft',
  university_id uuid references public.universities (id) on delete set null,
  college_id uuid references public.colleges (id) on delete set null,
  course_id uuid references public.courses (id) on delete set null,
  branch_id uuid references public.branches (id) on delete set null,
  scheme_id uuid references public.schemes (id) on delete set null,
  batch_id uuid references public.admission_batches (id) on delete set null,
  semester_id uuid references public.semesters (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  unit_id uuid references public.units (id) on delete set null,
  external_url text,
  file_name text,
  file_size_mb numeric(8, 2),
  version integer not null default 1,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resources_title_length check (char_length(title) between 3 and 200),
  constraint resources_version_positive check (version >= 1),
  constraint resources_file_size_non_negative check (file_size_mb is null or file_size_mb >= 0),
  constraint resources_has_source check (
    (external_url is not null and char_length(external_url) > 0)
    or (file_name is not null and char_length(file_name) > 0)
  )
);

-- ---------------------------------------------------------------------------
-- Tags (normalised many-to-many)
-- ---------------------------------------------------------------------------

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  constraint tags_name_key unique (name),
  constraint tags_name_format check (
    name = lower(name) and char_length(name) between 1 and 40
  )
);

create table if not exists public.resource_tags (
  resource_id uuid not null references public.resources (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (resource_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Indexes (foreign key columns are not indexed automatically in Postgres)
-- ---------------------------------------------------------------------------

create index if not exists colleges_university_id_idx on public.colleges (university_id);
create index if not exists courses_college_id_idx on public.courses (college_id);
create index if not exists branches_course_id_idx on public.branches (course_id);
create index if not exists schemes_branch_id_idx on public.schemes (branch_id);
create index if not exists admission_batches_scheme_id_idx on public.admission_batches (scheme_id);
create index if not exists subjects_branch_id_idx on public.subjects (branch_id);
create index if not exists subjects_semester_id_idx on public.subjects (semester_id);
create index if not exists units_subject_id_idx on public.units (subject_id);

create index if not exists profiles_branch_id_idx on public.profiles (branch_id);
create index if not exists profiles_college_id_idx on public.profiles (college_id);

create index if not exists resources_status_idx on public.resources (status);
create index if not exists resources_owner_id_idx on public.resources (owner_id);
create index if not exists resources_subject_id_idx on public.resources (subject_id);
create index if not exists resources_branch_id_idx on public.resources (branch_id);
create index if not exists resources_semester_id_idx on public.resources (semester_id);
create index if not exists resources_updated_at_idx on public.resources (updated_at desc);
create index if not exists resource_tags_tag_id_idx on public.resource_tags (tag_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists resources_set_updated_at on public.resources;
create trigger resources_set_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

-- Stamp the first publish time so discovery can order by it later.
create or replace function public.set_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists resources_set_published_at on public.resources;
create trigger resources_set_published_at
  before insert or update on public.resources
  for each row execute function public.set_published_at();

-- Create a profile whenever a new auth user signs up.
-- SECURITY DEFINER is required because the trigger runs as the auth service,
-- and search_path is pinned to keep it safe.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'New member'
    ),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
