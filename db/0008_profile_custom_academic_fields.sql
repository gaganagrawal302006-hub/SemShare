-- SemShare: allow students to enter academic details not yet in the shared catalogue.
-- Apply AFTER db/0001_init.sql (and the other core schema migrations).
-- Existing foreign-key fields remain available for future catalogue linking.

alter table public.profiles
  add column if not exists university_name text,
  add column if not exists college_name text,
  add column if not exists course_name text,
  add column if not exists branch_name text,
  add column if not exists batch_label text,
  add column if not exists semester_label text;

alter table public.profiles
  add constraint profiles_university_name_length
    check (university_name is null or char_length(university_name) between 2 and 160),
  add constraint profiles_college_name_length
    check (college_name is null or char_length(college_name) between 2 and 160),
  add constraint profiles_course_name_length
    check (course_name is null or char_length(course_name) between 2 and 120),
  add constraint profiles_branch_name_length
    check (branch_name is null or char_length(branch_name) between 2 and 160),
  add constraint profiles_batch_label_length
    check (batch_label is null or char_length(batch_label) between 2 and 40),
  add constraint profiles_semester_label_length
    check (semester_label is null or char_length(semester_label) between 2 and 40);
