-- SemShare — the public "avatars" bucket for profile photos.
--
-- PREPARED FOR REVIEW — NOT APPLIED. Do not run until the owner approves.
-- Apply AFTER db/0001_init.sql through db/0004_require_authenticated_reads.sql.
--
-- Mirrors what src/lib/avatar-service.ts does:
--   * uploads to "<user id>/avatar-<timestamp>.<ext>", so an owner can only
--     write inside their own folder, and
--   * serves the object through its public URL (read-only).
--
-- Reading an avatar is public (it appears next to contributions); uploads,
-- replacement and deletion are owner-only. No service-role key is involved.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Objects live at "<owner_id>/avatar-...", so a signed-in user may only write
-- under their own uid prefix.
drop policy if exists "Owners can upload their own avatar" on storage.objects;
create policy "Owners can upload their own avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owners can update their own avatar" on storage.objects;
create policy "Owners can update their own avatar"
on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owners can delete their own avatar" on storage.objects;
create policy "Owners can delete their own avatar"
on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Avatars are readable by everyone, signed in or not.
drop policy if exists "Avatars are publicly readable" on storage.objects;
create policy "Avatars are publicly readable"
on storage.objects for select
using (bucket_id = 'avatars');
