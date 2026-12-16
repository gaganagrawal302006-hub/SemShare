-- SemShare — private student-document verification and first admin.
-- Uploaded proof is private and automatically removed after a decision.
-- The first existing SemShare account (the profile ID supplied in the user's
-- own earlier browser error) is provisioned as the initial verification admin.

create table if not exists public.semshare_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.semshare_admins enable row level security;
revoke all on public.semshare_admins from public, anon, authenticated;
grant all on public.semshare_admins to service_role;

insert into public.semshare_admins (user_id)
select id from auth.users
where id = '8bedbd2a-b48f-412f-92cc-01aa3291ed74'::uuid
on conflict (user_id) do nothing;

create table if not exists public.college_document_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('college_id', 'admission_letter', 'fee_receipt', 'bonafide')),
  document_path text,
  note text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewer_id uuid references public.semshare_admins(user_id) on delete set null,
  rejection_reason text
);

create index if not exists college_document_submissions_user_idx
  on public.college_document_submissions (user_id, created_at desc);
create unique index if not exists college_document_one_pending_per_user
  on public.college_document_submissions (user_id)
  where status = 'pending';

alter table public.college_document_submissions enable row level security;
drop policy if exists "Students can view own verification submissions" on public.college_document_submissions;
create policy "Students can view own verification submissions"
  on public.college_document_submissions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can submit own verification documents" on public.college_document_submissions;
create policy "Students can submit own verification documents"
  on public.college_document_submissions for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and reviewer_id is null
    and reviewed_at is null
    and rejection_reason is null
    and document_path is not null
    and document_path like ((select auth.uid())::text || '/%')
  );

grant select, insert on public.college_document_submissions to authenticated;
revoke update, delete, truncate, references, trigger on public.college_document_submissions from public, anon, authenticated;
grant all on public.college_document_submissions to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'college-verification-documents',
  'college-verification-documents',
  false,
  10485760,
  array['application/pdf','image/jpeg','image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf','image/jpeg','image/png'];

drop policy if exists "Students upload own college proof" on storage.objects;
create policy "Students upload own college proof"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'college-verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Students read own college proof" on storage.objects;
create policy "Students read own college proof"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'college-verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Students delete own unreviewed college proof" on storage.objects;
create policy "Students delete own unreviewed college proof"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'college-verification-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (
      select 1 from public.college_document_submissions d
      where d.user_id = (select auth.uid())
        and d.document_path = name
        and d.status = 'pending'
    )
  );

notify pgrst, 'reload schema';
