-- Avatars remain private to the internet, but every authenticated SemShare
-- member can view them beside a contributor's resources.
drop policy if exists "Signed-in students can read own avatars" on storage.objects;
drop policy if exists "Signed-in students can read avatars" on storage.objects;
create policy "Signed-in students can read avatars"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars');
