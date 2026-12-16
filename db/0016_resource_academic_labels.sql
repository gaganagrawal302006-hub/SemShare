-- SemShare: preserve editable academic labels on resource uploads.
-- Foreign-key links are retained when a value matches the shared catalogue;
-- custom institution/programme/semester/subject text remains searchable too.

alter table public.resources
  add column if not exists university_label text,
  add column if not exists college_label text,
  add column if not exists course_label text,
  add column if not exists branch_label text,
  add column if not exists batch_label text,
  add column if not exists semester_label text,
  add column if not exists subject_label text,
  add column if not exists unit_label text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'resources_university_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_university_label_length check (university_label is null or char_length(university_label) between 2 and 160);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_college_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_college_label_length check (college_label is null or char_length(college_label) between 2 and 160);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_course_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_course_label_length check (course_label is null or char_length(course_label) between 2 and 120);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_branch_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_branch_label_length check (branch_label is null or char_length(branch_label) between 2 and 160);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_batch_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_batch_label_length check (batch_label is null or char_length(batch_label) between 2 and 40);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_semester_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_semester_label_length check (semester_label is null or char_length(semester_label) between 2 and 40);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_subject_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_subject_label_length check (subject_label is null or char_length(subject_label) between 2 and 160);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'resources_unit_label_length' and conrelid = 'public.resources'::regclass) then
    alter table public.resources add constraint resources_unit_label_length check (unit_label is null or char_length(unit_label) between 1 and 160);
  end if;
end $$;

notify pgrst, 'reload schema';
