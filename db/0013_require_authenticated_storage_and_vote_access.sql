-- SemShare — enforce the no-guest-access rule at the database and file layer.
-- Avatars are now private and served to signed-in profile owners through short-lived signed URLs.

revoke all on all tables in schema public from anon, public;
revoke all on all sequences in schema public from anon, public;

-- Re-grant only the authenticated permissions required by the application.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- The voting table is never directly accessible to anonymous callers.
revoke all on public.resource_votes from anon, public;
grant select, insert, delete on public.resource_votes to authenticated;

-- Verification submissions are private to their owner; admin access is only
-- performed by service-role Edge Functions.
revoke all on public.college_document_submissions from anon, public;
grant select, insert on public.college_document_submissions to authenticated;
revoke all on public.college_email_verifications from anon, public;
grant select on public.college_email_verifications to authenticated;
revoke all on public.college_email_domains from anon, public;
grant select on public.college_email_domains to authenticated;
revoke all on public.semshare_admins from anon, public, authenticated;
grant all on public.semshare_admins to service_role;

-- No public buckets. Resource, verification and avatar files require a user session.
update storage.buckets set public = false where id = 'avatars';
drop policy if exists "Avatars are publicly readable" on storage.objects;
drop policy if exists "Signed-in students can read own avatars" on storage.objects;
create policy "Signed-in students can read own avatars"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Public access to any SemShare bucket is explicitly removed.
drop policy if exists "Public can read avatars" on storage.objects;
drop policy if exists "Public can read resources" on storage.objects;

notify pgrst, 'reload schema';
