-- Keep ballot identities private while exposing only aggregate counts.
-- SECURITY DEFINER functions live in a non-exposed schema, validate auth.uid(),
-- and use a fixed search_path. The public views are removed to avoid RLS bypass.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

drop view if exists public.resource_vote_stats;
drop view if exists public.overall_contributor_leaderboard;
drop view if exists public.college_contributor_leaderboard;

create or replace function private.get_resource_vote_stats(p_resource_id uuid)
returns table(total_helpful_votes integer, college_reward_votes integer)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    count(rv.user_id)::integer,
    count(rv.user_id) filter (
      where contributor.college_verification_status = 'verified'
        and contributor.college_email_verified_expires_at > now()
        and voter.college_verification_status = 'verified'
        and voter.college_email_verified_expires_at > now()
        and contributor.college_identity_key is not null
        and contributor.college_identity_key = voter.college_identity_key
    )::integer
  from public.resources r
  left join public.profiles contributor on contributor.id = r.owner_id
  left join public.resource_votes rv on rv.resource_id = r.id
  left join public.profiles voter on voter.id = rv.user_id
  where r.id = p_resource_id
    and auth.uid() is not null
  group by r.id
$$;

create or replace function private.get_overall_contributor_leaderboard()
returns table(contributor_id uuid, display_name text, helpful_votes integer, published_resources integer)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select p.id, p.display_name, count(rv.resource_id)::integer, count(distinct r.id)::integer
  from public.profiles p
  join public.resources r on r.owner_id = p.id and r.status = 'published'
  join public.resource_votes rv on rv.resource_id = r.id
  where auth.uid() is not null
  group by p.id, p.display_name
$$;

create or replace function private.get_college_contributor_leaderboard()
returns table(
  contributor_id uuid,
  display_name text,
  university_name text,
  college_name text,
  branch_cohort text,
  semester_cohort text,
  verified_voters integer,
  eligible_students integer,
  participation_rate numeric,
  required_voters integer,
  reward_eligible boolean,
  published_resources integer
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  with verified_students as (
    select p.id, p.display_name, p.university_name, p.college_name, p.college_identity_key,
      lower(coalesce(nullif(trim(p.branch_name), ''), 'all branches')) as branch_cohort,
      lower(coalesce(nullif(trim(p.semester_label), ''), 'all semesters')) as semester_cohort
    from public.profiles p
    where p.college_verification_status = 'verified'
      and p.college_email_verified_expires_at > now()
      and p.college_identity_key is not null
  ),
  population as (
    select college_identity_key, branch_cohort, semester_cohort, count(*)::integer as eligible_students
    from verified_students
    group by college_identity_key, branch_cohort, semester_cohort
  ),
  contributor_votes as (
    select owner.id as contributor_id, count(distinct voter.id)::integer as verified_voters,
      count(distinct r.id)::integer as published_resources
    from verified_students owner
    join public.resources r on r.owner_id = owner.id and r.status = 'published'
    join public.resource_votes rv on rv.resource_id = r.id
    join verified_students voter on voter.id = rv.user_id
      and voter.college_identity_key = owner.college_identity_key
      and voter.branch_cohort = owner.branch_cohort
      and voter.semester_cohort = owner.semester_cohort
    group by owner.id
  )
  select owner.id, owner.display_name, owner.university_name, owner.college_name,
    owner.branch_cohort, owner.semester_cohort,
    coalesce(cv.verified_voters, 0)::integer, pop.eligible_students,
    round(coalesce(cv.verified_voters, 0)::numeric / nullif(pop.eligible_students, 0) * 100, 2),
    greatest(3, ceil(pop.eligible_students * 0.02)::integer),
    (pop.eligible_students >= 5 and coalesce(cv.verified_voters, 0) >= greatest(3, ceil(pop.eligible_students * 0.02)::integer)),
    coalesce(cv.published_resources, 0)::integer
  from verified_students owner
  join population pop on pop.college_identity_key = owner.college_identity_key
    and pop.branch_cohort = owner.branch_cohort
    and pop.semester_cohort = owner.semester_cohort
  left join contributor_votes cv on cv.contributor_id = owner.id
  where auth.uid() is not null
$$;

revoke all on function private.get_resource_vote_stats(uuid) from public, anon;
revoke all on function private.get_overall_contributor_leaderboard() from public, anon;
revoke all on function private.get_college_contributor_leaderboard() from public, anon;
grant execute on function private.get_resource_vote_stats(uuid) to authenticated;
grant execute on function private.get_overall_contributor_leaderboard() to authenticated;
grant execute on function private.get_college_contributor_leaderboard() to authenticated;

notify pgrst, 'reload schema';
