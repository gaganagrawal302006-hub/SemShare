-- SemShare — verified Satna/Rewa university and college catalogue additions.
--
-- Sources checked 16 Dec 2026:
-- AKS University official faculties/programmes:
--   https://www.aksuniversity.ac.in/Scheme-and-Syllabus
--   https://www.aksuniversity.ac.in/Department-of-Computer-Engineering-and-Technology?language=en
-- APSU official affiliated-college lists:
--   https://apsurewa.ac.in/Affiliated-College/Government-College
--   https://apsurewa.ac.in/Affiliated-College/Private-College
--   https://apsurewa.ac.in/college-affiliation
-- JNCT official programme affiliations:
--   https://www.jnctrewa.com/
--
-- JNCT is intentionally represented under both universities: its own site
-- identifies engineering programmes with RGPV and its MBA with APSU.
-- No sample student/resource content is inserted.

insert into public.universities (name, short_name)
values
  ('AKS University, Satna', 'AKS'),
  ('Awadhesh Pratap Singh University (APSU), Rewa', 'APSU')
on conflict (name) do update
set short_name = excluded.short_name;

-- Colleges / campuses. The APSU list contains a representative set of
-- officially listed affiliated colleges, not an exhaustive catalogue.
insert into public.colleges (university_id, name)
select u.id, v.college_name
from (values
  ('AKS University, Satna', 'AKS University Main Campus, Satna'),

  ('Awadhesh Pratap Singh University (APSU), Rewa', 'Government Model Science College, Rewa'),
  ('Awadhesh Pratap Singh University (APSU), Rewa', 'Government College, Gurh, Rewa'),
  ('Awadhesh Pratap Singh University (APSU), Rewa', 'Rewa Institute of Technology, Ratahara, Rewa'),
  ('Awadhesh Pratap Singh University (APSU), Rewa', 'Unique College of Technology, Rewa'),
  ('Awadhesh Pratap Singh University (APSU), Rewa', 'Jawaharlal Nehru College of Technology, Rewa'),

  -- JNCT's official website lists its engineering programmes under RGPV.
  ('Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal', 'Jawaharlal Nehru College of Technology, Rewa')
) as v(university_name, college_name)
join public.universities u on u.name = v.university_name
on conflict (university_id, name) do nothing;

-- AKS University programmes documented on its official website. Branch rows
-- are suggestions; students can still type a specialisation not listed here.
with campus as (
  select c.id
  from public.colleges c
  join public.universities u on u.id = c.university_id
  where u.name = 'AKS University, Satna'
    and c.name = 'AKS University Main Campus, Satna'
),
programme_names(name) as (
  values
    ('B.Tech'),
    ('Diploma'),
    ('M.Tech'),
    ('BCA'),
    ('B.Sc. (IT)'),
    ('MCA')
)
insert into public.courses (college_id, name)
select campus.id, programme_names.name
from campus cross join programme_names
on conflict (college_id, name) do nothing;

with course_branches(course_name, branch_name) as (
  values
    ('B.Tech', 'Computer Science Engineering'),
    ('B.Tech', 'Computer Science Engineering (Artificial Intelligence & Data Science)'),
    ('B.Tech', 'Computer Science Engineering (Cyber Security)'),
    ('B.Tech', 'Computer Science Engineering (Artificial Intelligence & Machine Learning)'),
    ('B.Tech', 'Civil Engineering'),
    ('B.Tech', 'Cement Technology'),
    ('B.Tech', 'Mining Engineering'),
    ('B.Tech', 'Electrical Engineering'),
    ('B.Tech', 'Mechanical Engineering'),
    ('Diploma', 'Computer Science Engineering'),
    ('Diploma', 'Civil Engineering'),
    ('Diploma', 'Cement Technology'),
    ('Diploma', 'Electrical Engineering'),
    ('Diploma', 'Mechanical Engineering'),
    ('Diploma', 'Mining Engineering'),
    ('Diploma', 'Agriculture Engineering'),
    ('M.Tech', 'Computer Science and Engineering'),
    ('BCA', 'Computer Applications'),
    ('B.Sc. (IT)', 'Information Technology'),
    ('MCA', 'Computer Applications')
)
insert into public.branches (course_id, name)
select cr.id, cb.branch_name
from course_branches cb
join public.courses cr on cr.name = cb.course_name
join public.colleges c on c.id = cr.college_id
join public.universities u on u.id = c.university_id
where u.name = 'AKS University, Satna'
  and c.name = 'AKS University Main Campus, Satna'
on conflict (course_id, name) do nothing;

-- JNCT's current official website lists B.Tech, M.Tech and Diploma programmes
-- and specifically says MBA is from APSU. Keep those affiliations separate.
insert into public.courses (college_id, name)
select c.id, v.course_name
from (values
  ('Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal', 'B.Tech'),
  ('Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal', 'M.Tech'),
  ('Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal', 'Diploma'),
  ('Awadhesh Pratap Singh University (APSU), Rewa', 'MBA')
) as v(university_name, course_name)
join public.universities u on u.name = v.university_name
join public.colleges c on c.university_id = u.id
where c.name = 'Jawaharlal Nehru College of Technology, Rewa'
on conflict (college_id, name) do nothing;

notify pgrst, 'reload schema';
