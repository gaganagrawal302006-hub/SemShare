-- SemShare — Phase 3 seed data.
--
-- Apply with the Supabase MCP `apply_migration` tool (name: sem_share_seed),
-- after db/0001_init.sql and db/0002_rls.sql.
--
-- Seeds the academic taxonomy used by the frontend fixtures, plus the same
-- demo resources so a freshly connected database is not empty. Everything here
-- is idempotent: reference rows upsert on their natural keys and resource rows
-- are skipped when a row with the same title already exists.
--
-- Seeded resources deliberately have no owner_id (they are not tied to a real
-- account), so the app renders them as library content rather than "yours".

-- ---------------------------------------------------------------------------
-- Academic taxonomy
-- ---------------------------------------------------------------------------

do $$
declare
  v_i int;
  u_meridian uuid;
  u_rivermark uuid;
  c_eng uuid;
  c_sci uuid;
  cr_cs uuid;
  cr_ee uuid;
  cr_math uuid;
  br_cse uuid;
  br_it uuid;
  br_ee uuid;
  br_math uuid;
begin
  -- Universities
  insert into public.universities (name, short_name)
  values ('Meridian University', 'MU'), ('Rivermark Institute of Technology', 'RIT')
  on conflict (name) do nothing;

  select id into u_meridian from public.universities where name = 'Meridian University';
  select id into u_rivermark from public.universities where name = 'Rivermark Institute of Technology';

  -- Colleges
  insert into public.colleges (university_id, name)
  values
    (u_meridian, 'School of Engineering'),
    (u_rivermark, 'College of Applied Sciences')
  on conflict (university_id, name) do nothing;

  select id into c_eng from public.colleges
    where university_id = u_meridian and name = 'School of Engineering';
  select id into c_sci from public.colleges
    where university_id = u_rivermark and name = 'College of Applied Sciences';

  -- Courses
  insert into public.courses (college_id, name)
  values
    (c_eng, 'B.Tech Computer Science'),
    (c_eng, 'B.Tech Electrical Engineering'),
    (c_sci, 'B.Sc Mathematics')
  on conflict (college_id, name) do nothing;

  select id into cr_cs from public.courses where college_id = c_eng and name = 'B.Tech Computer Science';
  select id into cr_ee from public.courses where college_id = c_eng and name = 'B.Tech Electrical Engineering';
  select id into cr_math from public.courses where college_id = c_sci and name = 'B.Sc Mathematics';

  -- Branches
  insert into public.branches (course_id, name)
  values
    (cr_cs, 'Computer Science & Engineering'),
    (cr_cs, 'Information Technology'),
    (cr_ee, 'Electrical Engineering'),
    (cr_math, 'Mathematics')
  on conflict (course_id, name) do nothing;

  select id into br_cse from public.branches where course_id = cr_cs and name = 'Computer Science & Engineering';
  select id into br_it from public.branches where course_id = cr_cs and name = 'Information Technology';
  select id into br_ee from public.branches where course_id = cr_ee and name = 'Electrical Engineering';
  select id into br_math from public.branches where course_id = cr_math and name = 'Mathematics';

  -- Schemes
  insert into public.schemes (branch_id, name)
  values
    (br_cse, '2022 Regulation'),
    (br_cse, '2024 Regulation'),
    (br_cse, '2020 Regulation'),
    (br_math, '2020 Regulation')
  on conflict (branch_id, name) do nothing;

  -- Admission batches
  insert into public.admission_batches (scheme_id, label, start_year, end_year)
  select s.id, v.label, v.start_year, v.end_year
  from (values
    ('2022 Regulation', '2024–28', 2024, 2028),
    ('2022 Regulation', '2023–27', 2023, 2027),
    ('2022 Regulation', '2022–26', 2022, 2026)
  ) as v(scheme_name, label, start_year, end_year)
  join public.schemes s on s.branch_id = br_cse and s.name = v.scheme_name
  on conflict (scheme_id, label) do nothing;

  insert into public.admission_batches (scheme_id, label, start_year, end_year)
  select s.id, '2023–27', 2023, 2027
  from public.schemes s
  where s.branch_id = br_math and s.name = '2020 Regulation'
  on conflict (scheme_id, label) do nothing;

  -- Semesters 1..8
  for v_i in 1..8 loop
    insert into public.semesters (number, label)
    values (v_i::smallint, 'Semester ' || v_i)
    on conflict (number) do nothing;
  end loop;

  -- Subjects for the Computer Science branch, semester 5
  insert into public.subjects (branch_id, semester_id, name, code)
  select br_cse, sem.id, v.name, v.code
  from (values
    ('Data Structures', 'CS301'),
    ('Operating Systems', 'CS302'),
    ('Database Management Systems', 'CS303'),
    ('Computer Networks', 'CS304')
  ) as v(name, code)
  join public.semesters sem on sem.number = 5
  on conflict (branch_id, semester_id, name) do nothing;

  -- Discrete Mathematics for the Mathematics branch, semester 3
  insert into public.subjects (branch_id, semester_id, name, code)
  select br_math, sem.id, 'Discrete Mathematics', 'MA201'
  from public.semesters sem
  where sem.number = 3
  on conflict (branch_id, semester_id, name) do nothing;

  -- Four units for every subject on the two seeded branches
  insert into public.units (subject_id, number, title)
  select sub.id, u.n, u.title
  from public.subjects sub
  cross join (values
    (1, 'Unit 1 · Foundations'),
    (2, 'Unit 2 · Core concepts'),
    (3, 'Unit 3 · Trees'),
    (4, 'Unit 4 · Graphs')
  ) as u(n, title)
  where sub.branch_id in (br_cse, br_math)
  on conflict (subject_id, number) do nothing;
end $$;

-- ---------------------------------------------------------------------------
-- Demo resources
-- ---------------------------------------------------------------------------

insert into public.resources (
  title,
  description,
  resource_type,
  status,
  university_id,
  college_id,
  course_id,
  branch_id,
  scheme_id,
  batch_id,
  semester_id,
  subject_id,
  unit_id,
  external_url,
  file_name,
  file_size_mb,
  version
)
select
  v.title,
  v.description,
  v.resource_type::public.resource_type,
  v.status::public.resource_status,
  uni.id,
  col.id,
  crs.id,
  br.id,
  sch.id,
  bat.id,
  sem.id,
  sub.id,
  un.id,
  v.external_url,
  v.file_name,
  v.file_size_mb,
  v.version
from (values
  (
    'Data structures quick revision',
    'A concise set of diagrams and worked examples for tree traversals and balancing.',
    'notes', 'published',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Data Structures', 3,
    null, 'ds-trees-revision.pdf', 2.40, 1
  ),
  (
    'Operating Systems end-semester paper',
    'Previous-year questions with a clean scan of the original question paper.',
    'pyq', 'published',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Operating Systems', 1,
    null, 'os-end-sem-2024.pdf', 1.70, 1
  ),
  (
    'Database normalization lab record',
    'Step-by-step practical write-up for functional dependencies and normalization.',
    'practical_material', 'pending_review',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Database Management Systems', 2,
    null, 'dbms-normalization-lab.pdf', 3.20, 1
  ),
  (
    'Routing protocols — assignment 2',
    'A draft comparison of distance-vector and link-state routing protocols.',
    'assignment', 'draft',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Computer Networks', 4,
    null, 'cn-assignment-2-draft.pdf', 1.10, 1
  ),
  (
    'OS concepts — lecture playlist',
    'A hand-picked video playlist covering processes, threads, and scheduling.',
    'youtube', 'unpublished',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Operating Systems', 1,
    'https://youtube.com/', 'YouTube playlist', 0.00, 1
  ),
  (
    'Discrete mathematics midterm papers',
    'Two earlier midterm papers with marking notes for set theory and relations.',
    'pyq', 'published',
    'Rivermark Institute of Technology', 'College of Applied Sciences', 'B.Sc Mathematics',
    'Mathematics', '2020 Regulation', '2023–27', 3, 'Discrete Mathematics', 2,
    null, 'discrete-math-midterms.zip', 5.60, 1
  ),
  (
    'Graph algorithms: a visual guide',
    'Color-coded walkthroughs for BFS, DFS, and shortest-path problems.',
    'notes', 'published',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Data Structures', 4,
    null, 'graph-algorithms-guide.pdf', 2.80, 2
  ),
  (
    'SQL joins and queries — practice set',
    'Short practice questions for joins, subqueries, and aggregate functions.',
    'assignment', 'published',
    'Meridian University', 'School of Engineering', 'B.Tech Computer Science',
    'Computer Science & Engineering', '2022 Regulation', '2024–28', 5, 'Database Management Systems', 2,
    null, 'sql-practice-set.pdf', 0.90, 1
  )
) as v(
  title, description, resource_type, status,
  university, college, course, branch, scheme, batch, semester_number, subject, unit_number,
  external_url, file_name, file_size_mb, version
)
join public.universities uni on uni.name = v.university
join public.colleges col on col.university_id = uni.id and col.name = v.college
join public.courses crs on crs.college_id = col.id and crs.name = v.course
join public.branches br on br.course_id = crs.id and br.name = v.branch
join public.schemes sch on sch.branch_id = br.id and sch.name = v.scheme
join public.admission_batches bat on bat.scheme_id = sch.id and bat.label = v.batch
join public.semesters sem on sem.number = v.semester_number
join public.subjects sub
  on sub.branch_id = br.id and sub.semester_id = sem.id and sub.name = v.subject
join public.units un on un.subject_id = sub.id and un.number = v.unit_number
where not exists (select 1 from public.resources r where r.title = v.title);

-- ---------------------------------------------------------------------------
-- Tags (lower case, as required by the tags_name_format constraint)
-- ---------------------------------------------------------------------------

insert into public.tags (name)
select distinct v.name
from (values
  ('trees'), ('revision'), ('diagrams'),
  ('end semester'), ('2024'), ('exam prep'),
  ('lab'), ('normalization'), ('sql'),
  ('routing'), ('assignment'), ('draft'),
  ('video'), ('processes'), ('playlist'),
  ('midterm'), ('sets'), ('relations'),
  ('graphs'), ('visual guide'), ('algorithms'),
  ('practice'), ('queries')
) as v(name)
on conflict (name) do nothing;

insert into public.resource_tags (resource_id, tag_id)
select r.id, t.id
from (values
  ('Data structures quick revision', 'trees'),
  ('Data structures quick revision', 'revision'),
  ('Data structures quick revision', 'diagrams'),
  ('Operating Systems end-semester paper', 'end semester'),
  ('Operating Systems end-semester paper', '2024'),
  ('Operating Systems end-semester paper', 'exam prep'),
  ('Database normalization lab record', 'lab'),
  ('Database normalization lab record', 'normalization'),
  ('Database normalization lab record', 'sql'),
  ('Routing protocols — assignment 2', 'routing'),
  ('Routing protocols — assignment 2', 'assignment'),
  ('Routing protocols — assignment 2', 'draft'),
  ('OS concepts — lecture playlist', 'video'),
  ('OS concepts — lecture playlist', 'processes'),
  ('OS concepts — lecture playlist', 'playlist'),
  ('Discrete mathematics midterm papers', 'midterm'),
  ('Discrete mathematics midterm papers', 'sets'),
  ('Discrete mathematics midterm papers', 'relations'),
  ('Graph algorithms: a visual guide', 'graphs'),
  ('Graph algorithms: a visual guide', 'visual guide'),
  ('Graph algorithms: a visual guide', 'algorithms'),
  ('SQL joins and queries — practice set', 'sql'),
  ('SQL joins and queries — practice set', 'practice'),
  ('SQL joins and queries — practice set', 'queries')
) as v(resource_title, tag_name)
join public.resources r on r.title = v.resource_title
join public.tags t on t.name = v.tag_name
on conflict (resource_id, tag_id) do nothing;
