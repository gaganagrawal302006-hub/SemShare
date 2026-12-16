-- SemShare — college email verification and fair helpful voting.
--
-- Email is verified through a separate temporary Supabase Auth identity so
-- the student remains signed in to their normal SemShare account.
-- The temporary identity is deleted after a successful callback.
--
-- Overall helpful votes include every signed-in student. College reward credit
-- requires a current verified identity for the same college for BOTH voter and
-- contributor. College participation is measured within the branch/semester
-- cohort when those values are available.

alter table public.profiles
  add column if not exists college_verification_status text not null default 'unverified',
  add column if not exists college_email_verified_at timestamptz,
  add column if not exists college_email_verified_expires_at timestamptz,
  add column if not exists college_identity_key text
    generated always as (
      nullif(
        regexp_replace(
          lower(coalesce(university_name, '') || '|' || coalesce(college_name, '')),
          '[^a-z0-9]+', '', 'g'
        ),
        ''
      )
    ) stored;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_college_verification_status_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_college_verification_status_check
      check (college_verification_status in ('unverified', 'pending', 'verified', 'expired', 'rejected'));
  end if;
end $$;

create index if not exists profiles_college_identity_key_idx
  on public.profiles (college_identity_key)
  where college_identity_key is not null;

-- Only institution-owned domains published by the institution or a government
-- directory are listed. This confirms control of an institution-domain mailbox;
-- it does not claim that the college has independently checked current enrolment.
create table if not exists public.college_email_domains (
  id uuid primary key default gen_random_uuid(),
  university_name text not null,
  college_name text not null,
  domain text not null,
  source_url text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint college_email_domains_domain_format
    check (domain = lower(domain) and domain !~ '@' and position('.' in domain) > 1),
  constraint college_email_domains_unique
    unique (university_name, college_name, domain)
);

alter table public.college_email_domains enable row level security;
drop policy if exists "Signed-in users can view active college email domains" on public.college_email_domains;
create policy "Signed-in users can view active college email domains"
  on public.college_email_domains for select to authenticated using (active);
grant select on public.college_email_domains to authenticated;
revoke insert, update, delete on public.college_email_domains from anon, authenticated;

insert into public.college_email_domains (university_name, college_name, domain, source_url)
values
  (
    'AKS University, Satna',
    'AKS University Main Campus, Satna',
    'aksuniversity.ac.in',
    'https://satna.nic.in/en/public-utility/aks-university/'
  ),
  (
    'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal',
    'Lakshmi Narain College of Technology (LNCT), Bhopal',
    'lnct.ac.in',
    'https://lnct.ac.in/contact/'
  ),
  (
    'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal',
    'Vindhya Institute of Technology & Science (VITS), Satna',
    'vitsdpr.ac.in',
    'https://www.vitsdpr.ac.in/contact'
  ),
  (
    'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal',
    'Samrat Ashok Technological Institute (SATI), Vidisha',
    'satiengg.org',
    'https://vidisha.nic.in/en/public-utility/sati/'
  )
on conflict (university_name, college_name, domain) do update
  set source_url = excluded.source_url,
      active = true;

-- Never store the raw college email in a client-readable table. A SHA-256
-- digest is sufficient to enforce one active college identity per mailbox.
create table if not exists public.college_email_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  college_email_hash text not null,
  temporary_auth_user_id uuid,
  status text not null default 'pending',
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null,
  verified_at timestamptz,
  constraint college_email_verifications_status_check
    check (status in ('pending', 'verified', 'expired', 'rejected'))
);

create index if not exists college_email_verifications_user_created_idx
  on public.college_email_verifications (user_id, requested_at desc);
create unique index if not exists college_email_verifications_active_email_idx
  on public.college_email_verifications (college_email_hash)
  where status in ('pending', 'verified');
create unique index if not exists college_email_verifications_active_user_idx
  on public.college_email_verifications (user_id)
  where status = 'pending';

alter table public.college_email_verifications enable row level security;
drop policy if exists "Students can view their own college email verification" on public.college_email_verifications;
create policy "Students can view their own college email verification"
  on public.college_email_verifications for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.college_email_verifications to authenticated;
revoke insert, update, delete on public.college_email_verifications from anon, authenticated;

-- One vote per signed-in user per published resource. Voter identities never
-- appear in public aggregate views.
create table if not exists public.resource_votes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);

create index if not exists resource_votes_resource_idx
  on public.resource_votes (resource_id, created_at desc);

alter table public.resource_votes enable row level security;

drop policy if exists "Students can view their own resource votes" on public.resource_votes;
create policy "Students can view their own resource votes"
  on public.resource_votes for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Signed-in students can vote on published resources" on public.resource_votes;
create policy "Signed-in students can vote on published resources"
  on public.resource_votes for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.resources r
      where r.id = resource_id
        and r.status = 'published'
        and r.owner_id is distinct from (select auth.uid())
    )
  );

drop policy if exists "Students can remove their own resource vote" on public.resource_votes;
create policy "Students can remove their own resource vote"
  on public.resource_votes for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.resource_votes to authenticated;
revoke update, truncate, references, trigger on public.resource_votes from anon, authenticated;

-- Aggregates intentionally expose counts only; the base vote table remains
-- private to each voter through RLS. Access is restricted to signed-in members.
create or replace view public.resource_vote_stats
with (security_invoker = false) as
select
  r.id as resource_id,
  count(rv.user_id)::integer as total_helpful_votes,
  count(rv.user_id) filter (
    where contributor.college_verification_status = 'verified'
      and contributor.college_email_verified_expires_at > now()
      and voter.college_verification_status = 'verified'
      and voter.college_email_verified_expires_at > now()
      and contributor.college_identity_key is not null
      and contributor.college_identity_key = voter.college_identity_key
  )::integer as college_reward_votes
from public.resources r
left join public.profiles contributor on contributor.id = r.owner_id
left join public.resource_votes rv on rv.resource_id = r.id
left join public.profiles voter on voter.id = rv.user_id
group by r.id;

revoke all on public.resource_vote_stats from anon;
grant select on public.resource_vote_stats to authenticated;

create or replace view public.overall_contributor_leaderboard
with (security_invoker = false) as
select
  p.id as contributor_id,
  p.display_name,
  count(rv.resource_id)::integer as helpful_votes,
  count(distinct r.id)::integer as published_resources
from public.profiles p
join public.resources r on r.owner_id = p.id and r.status = 'published'
join public.resource_votes rv on rv.resource_id = r.id
group by p.id, p.display_name
having count(rv.resource_id) > 0;

revoke all on public.overall_contributor_leaderboard from anon;
grant select on public.overall_contributor_leaderboard to authenticated;

-- College leaderboard: only verified students in the same college and (when
-- present) branch/semester cohort contribute. Each voter counts once per
-- contributor, even when they marked multiple resources from that contributor.
create or replace view public.college_contributor_leaderboard
with (security_invoker = false) as
with verified_students as (
  select
    p.id,
    p.display_name,
    p.university_name,
    p.college_name,
    p.college_identity_key,
    lower(coalesce(nullif(trim(p.branch_name), ''), 'all branches')) as branch_cohort,
    lower(coalesce(nullif(trim(p.semester_label), ''), 'all semesters')) as semester_cohort
  from public.profiles p
  where p.college_verification_status = 'verified'
    and p.college_email_verified_expires_at > now()
    and p.college_identity_key is not null
),
population as (
  select
    college_identity_key,
    branch_cohort,
    semester_cohort,
    count(*)::integer as eligible_students
  from verified_students
  group by college_identity_key, branch_cohort, semester_cohort
),
contributor_votes as (
  select
    owner.id as contributor_id,
    count(distinct voter.id)::integer as verified_voters,
    count(distinct r.id)::integer as published_resources
  from verified_students owner
  join public.resources r on r.owner_id = owner.id and r.status = 'published'
  join public.resource_votes rv on rv.resource_id = r.id
  join verified_students voter
    on voter.id = rv.user_id
   and voter.college_identity_key = owner.college_identity_key
   and voter.branch_cohort = owner.branch_cohort
   and voter.semester_cohort = owner.semester_cohort
  group by owner.id
)
select
  owner.id as contributor_id,
  owner.display_name,
  owner.university_name,
  owner.college_name,
  owner.branch_cohort,
  owner.semester_cohort,
  coalesce(cv.verified_voters, 0)::integer as verified_voters,
  pop.eligible_students,
  round(
    coalesce(cv.verified_voters, 0)::numeric / nullif(pop.eligible_students, 0) * 100,
    2
  ) as participation_rate,
  greatest(3, ceil(pop.eligible_students * 0.02)::integer) as required_voters,
  (
    pop.eligible_students >= 5
    and coalesce(cv.verified_voters, 0) >= greatest(3, ceil(pop.eligible_students * 0.02)::integer)
  ) as reward_eligible,
  coalesce(cv.published_resources, 0)::integer as published_resources
from verified_students owner
join population pop
  on pop.college_identity_key = owner.college_identity_key
 and pop.branch_cohort = owner.branch_cohort
 and pop.semester_cohort = owner.semester_cohort
left join contributor_votes cv on cv.contributor_id = owner.id;

revoke all on public.college_contributor_leaderboard from anon;
grant select on public.college_contributor_leaderboard to authenticated;

-- Verification status cannot be modified through the public client. Any change
-- to university or college clears the old verified identity automatically.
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
    new.college_verification_status := 'unverified';
    new.college_email_verified_at := null;
    new.college_email_verified_expires_at := null;
  else
    new.verification_status := old.verification_status;
    new.verified_at := old.verified_at;

    if coalesce(new.university_name, '') is distinct from coalesce(old.university_name, '')
      or coalesce(new.college_name, '') is distinct from coalesce(old.college_name, '')
      or new.university_id is distinct from old.university_id
      or new.college_id is distinct from old.college_id
    then
      new.college_verification_status := 'unverified';
      new.college_email_verified_at := null;
      new.college_email_verified_expires_at := null;
    else
      new.college_verification_status := old.college_verification_status;
      new.college_email_verified_at := old.college_email_verified_at;
      new.college_email_verified_expires_at := old.college_email_verified_expires_at;
    end if;
  end if;

  return new;
end;
$$;

notify pgrst, 'reload schema';
