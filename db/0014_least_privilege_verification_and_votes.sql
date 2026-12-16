-- Tighten least-privilege grants after the no-guest-access migration.
revoke insert, update, delete, truncate, references, trigger
  on public.resource_votes from authenticated;
grant select, insert, delete on public.resource_votes to authenticated;

revoke insert, update, delete, truncate, references, trigger
  on public.college_document_submissions from authenticated;
grant select, insert on public.college_document_submissions to authenticated;

revoke insert, update, delete, truncate, references, trigger
  on public.college_email_verifications from authenticated;
grant select on public.college_email_verifications to authenticated;

revoke insert, update, delete, truncate, references, trigger
  on public.college_email_domains from authenticated;
grant select on public.college_email_domains to authenticated;

revoke all on public.semshare_admins from anon, public, authenticated;
grant all on public.semshare_admins to service_role;
