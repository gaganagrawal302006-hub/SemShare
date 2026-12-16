-- SemShare — RGPV (Bhopal) academic reference data.
--
-- PREPARED FOR REVIEW — NOT APPLIED. Do not run until the owner approves.
-- Apply with the Supabase MCP `apply_migration` tool (name: sem_share_rgpv),
-- after db/0001_init.sql, db/0002_rls.sql.
--
-- Adds one real university and its colleges / programmes / branches through the
-- existing reference tables (universities -> colleges -> courses -> branches).
-- It is idempotent: every row upserts on its natural key, so re-running cannot
-- create duplicates.
--
-- Sources (official only):
--   ACTS — https://actssatna.in/intake.html
--   LNCT — https://lnct.ac.in/lnct-college/
--   VITS — https://www.vitsdpr.ac.in/  and  https://www.vitsdpr.ac.in/AffiliationApprovals
--
-- Deliberately NOT seeded here, because there is no verified public evidence:
--   * schemes, admission batches, subjects and units (a student/contributor adds
--     these later), and
--   * any current-year intake or affiliation claim beyond what the sources state.
--
-- Out of scope on purpose:
--   * LNCT MBA — affiliated to Barkatullah University, not RGPV.
--   * LNCT&S, LNCT Excellence and LNCT University — separate institutions, not
--     merged into the main LNCT entry.
--   * VITS's separately affiliated management / commerce / pharmacy / science
--     institutions — not part of the VITS engineering college record.

-- ---------------------------------------------------------------------------
-- Traceability / verification flags for programmes
--
-- `source_url` records where a programme's affiliation was taken from, and
-- `needs_verification` marks a programme whose *current-year* affiliation could
-- not be confirmed from the official source. Both default to a safe value, so
-- existing rows are unaffected.
-- ---------------------------------------------------------------------------

alter table public.courses add column if not exists source_url text;
alter table public.courses add column if not exists needs_verification boolean not null default false;

do $$
declare
  u_rgpv uuid;
begin
  -- University -----------------------------------------------------------------
  insert into public.universities (name, short_name)
  values ('Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal', 'RGPV')
  on conflict (name) do update set short_name = excluded.short_name;

  select id into u_rgpv
  from public.universities
  where name = 'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal';

  -- Colleges -------------------------------------------------------------------
  insert into public.colleges (university_id, name)
  select u_rgpv, v.name
  from (values
    ('Aditya College of Technology & Science (ACTS), Satna'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal'),
    ('Vindhya Institute of Technology & Science (VITS), Satna')
  ) as v(name)
  on conflict (university_id, name) do nothing;

  -- Programmes (courses) -------------------------------------------------------
  -- `needs_verification` is true only for ACTS: its available RGPV affiliation
  -- letter covers 2024–25, so its current-year status is not confirmed.
  insert into public.courses (college_id, name, source_url, needs_verification)
  select c.id, v.course, v.source_url, v.needs_verification
  from (values
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'https://actssatna.in/intake.html', true),
    ('Aditya College of Technology & Science (ACTS), Satna', 'M.Tech', 'https://actssatna.in/intake.html', true),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'https://lnct.ac.in/lnct-college/', false),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'https://lnct.ac.in/lnct-college/', false),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'MCA', 'https://lnct.ac.in/lnct-college/', false),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'B.Tech', 'https://www.vitsdpr.ac.in/', false),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'Diploma', 'https://www.vitsdpr.ac.in/', false)
  ) as v(college, course, source_url, needs_verification)
  join public.colleges c on c.university_id = u_rgpv and c.name = v.college
  on conflict (college_id, name) do update
    set source_url = excluded.source_url,
        needs_verification = excluded.needs_verification;

  -- Branches -------------------------------------------------------------------
  insert into public.branches (course_id, name)
  select cr.id, v.branch
  from (values
    -- ACTS · B.Tech
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Computer Science and Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'CSE (Artificial Intelligence and Machine Learning)'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Civil Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Mechanical Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Electrical and Electronics Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Mining Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Fire Technology and Safety'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'B.Tech', 'Agriculture Technology'),
    -- ACTS · M.Tech
    ('Aditya College of Technology & Science (ACTS), Satna', 'M.Tech', 'Computer Science and Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'M.Tech', 'Energy Technology'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'M.Tech', 'Machine Design'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'M.Tech', 'Structural Engineering'),
    ('Aditya College of Technology & Science (ACTS), Satna', 'M.Tech', 'Mining Engineering'),
    -- LNCT · B.Tech
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'Computer Science and Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'CSE (Artificial Intelligence and Machine Learning)'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'CSE (Artificial Intelligence and Data Science)'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'Electronics and Communication Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'Electronics and Communication (Advanced Communication Technology)'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'Mechanical Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'Civil Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'B.Tech', 'Electrical and Electronics Engineering'),
    -- LNCT · M.Tech
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'Computer Science and Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'Construction Technology and Management'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'Structural Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'Power Electronics'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'Thermal Engineering'),
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'M.Tech', 'VLSI Design'),
    -- LNCT · MCA (single programme, no specialisations)
    ('Lakshmi Narain College of Technology (LNCT), Bhopal', 'MCA', 'Master of Computer Applications'),
    -- VITS · B.Tech
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'B.Tech', 'Computer Science and Engineering'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'B.Tech', 'Artificial Intelligence and Machine Learning'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'B.Tech', 'Electrical Engineering'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'B.Tech', 'Mechanical Engineering'),
    -- VITS · Diploma
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'Diploma', 'Computer Science and Engineering'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'Diploma', 'Electrical Engineering'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'Diploma', 'Mechanical Engineering'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'Diploma', 'Civil Engineering'),
    ('Vindhya Institute of Technology & Science (VITS), Satna', 'Diploma', 'Mining and Mine Surveying')
  ) as v(college, course, branch)
  join public.colleges c on c.university_id = u_rgpv and c.name = v.college
  join public.courses cr on cr.college_id = c.id and cr.name = v.course
  on conflict (course_id, name) do nothing;
end $$;
