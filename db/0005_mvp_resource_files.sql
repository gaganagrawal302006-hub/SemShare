-- SemShare MVP add-on: resource file metadata, the public contributor view,
-- and the private file bucket.
--
-- Apply AFTER db/0001_init.sql through db/0004_require_authenticated_reads.sql.
-- Everything here is additive and safe to run against the empty project.
--
-- This file mirrors what src/lib/resources-service.ts reads and writes:
--   resources.storage_path / mime_type / size_bytes
--   the public_profiles view (contributor display name + avatar)
--   the private "resource-files" bucket and its storage policies.

-- ---------------------------------------------------------------------------
-- 1. Resource file metadata
-- ---------------------------------------------------------------------------

alter table public.resources
  add column if not exists storage_path text,
  add column if not exists mime_type text,
  add column if not exists size_bytes bigint;

-- A resource now needs either an uploaded file (storage_path) or a link
-- (external_url). The original constraint only knew about file_name.
alter table public.resources
  drop constraint if exists resources_has_source;
alter table public.resources
  add constraint resources_has_source check (
    (external_url is not null and char_length(external_url) > 0)
    or (storage_path is not null and char_length(storage_path) > 0)
  );

-- ---------------------------------------------------------------------------
-- 2. Public contributor view
-- ---------------------------------------------------------------------------

-- security_invoker keeps the underlying profiles RLS in force, so this view is
-- only readable by the roles that can already read public.profiles.
create or replace view public.public_profiles
with (security_invoker = true) as
select
  id,
  display_name,
  avatar_url
from public.profiles;

grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Private storage bucket for uploaded PDFs
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resource-files', 'resource-files', false, 26214400, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Files are stored as "<owner_id>/<resource_id>/<file name>", so an owner may
-- only write under their own uid prefix.
drop policy if exists "Owners can upload their own resource files" on storage.objects;
create policy "Owners can upload their own resource files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'resource-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owners can update their own resource files" on storage.objects;
create policy "Owners can update their own resource files"
on storage.objects for update to authenticated
using (
  bucket_id = 'resource-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owners can delete their own resource files" on storage.objects;
create policy "Owners can delete their own resource files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'resource-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Signed-in users may read so short-lived signed URLs can be minted for
-- published resources. Downloads never use a public object URL.
drop policy if exists "Signed-in users can read resource files" on storage.objects;
create policy "Signed-in users can read resource files"
on storage.objects for select to authenticated
using (bucket_id = 'resource-files');
