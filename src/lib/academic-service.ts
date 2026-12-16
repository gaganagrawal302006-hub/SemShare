import type { AcademicSelection } from "@/components/academic-path-selects";
import { getSupabaseClient } from "./supabase";

/**
 * Reads the academic reference tables so a student can point their profile at
 * the right university, college, course, branch, batch and semester.
 *
 * Every call resolves to an empty list when the project is not configured or a
 * request fails, so the UI degrades to a readable (if empty) selector instead
 * of crashing.
 */

export interface AcademicOption {
  id: string;
  label: string;
}

export interface ResolvedAcademicPath {
  universityId: string | null;
  collegeId: string | null;
  courseId: string | null;
  branchId: string | null;
  batchId: string | null;
  semesterId: string | null;
}

function normaliseAcademicLabel(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function findOption(options: AcademicOption[], label: string): AcademicOption | undefined {
  const target = normaliseAcademicLabel(label);
  return target ? options.find((option) => normaliseAcademicLabel(option.label) === target) : undefined;
}

/**
 * Resolve editable profile labels to catalogue IDs where the selected values
 * exist. Custom entries remain valid labels and simply keep a null catalogue ID.
 */
export async function resolveAcademicPath(
  selection: AcademicSelection,
): Promise<ResolvedAcademicPath> {
  const [universities, semesters] = await Promise.all([fetchUniversities(), fetchSemesters()]);
  const university = findOption(universities, selection.university);
  const colleges = university ? await fetchColleges(university.id) : [];
  const college = findOption(colleges, selection.college);
  const courses = college ? await fetchCourses(college.id) : [];
  const course = findOption(courses, selection.course);
  const branches = course ? await fetchBranches(course.id) : [];
  const branch = findOption(branches, selection.branch);
  const batches = branch ? await fetchBatches(branch.id) : [];
  const batch = findOption(batches, selection.batch);
  const semester = findOption(semesters, selection.semester);

  return {
    universityId: university?.id ?? null,
    collegeId: college?.id ?? null,
    courseId: course?.id ?? null,
    branchId: branch?.id ?? null,
    batchId: batch?.id ?? null,
    semesterId: semester?.id ?? null,
  };
}

interface NamedRow {
  id: string;
  name: string | null;
}

interface LabelledRow {
  id: string;
  label: string | null;
}

async function run<T>(
  scope: string,
  query: () => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const client = getSupabaseClient();
  if (!client) {
    return [];
  }

  try {
    const { data, error } = await query();
    if (error) {
      console.warn(`[SemShare] Could not load ${scope}.`, error);
      return [];
    }
    return data ?? [];
  } catch (error) {
    console.warn(`[SemShare] Could not load ${scope}.`, error);
    return [];
  }
}

function toNamedOptions(rows: NamedRow[]): AcademicOption[] {
  return rows
    .filter((row) => Boolean(row.name))
    .map((row) => ({ id: row.id, label: row.name as string }));
}

function toLabelledOptions(rows: LabelledRow[]): AcademicOption[] {
  return rows
    .filter((row) => Boolean(row.label))
    .map((row) => ({ id: row.id, label: row.label as string }));
}

export async function fetchUniversities(): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client) {
    return [];
  }
  const rows = await run<NamedRow>("universities", () =>
    client.from("universities").select("id, name").order("name"),
  );
  return toNamedOptions(rows);
}

export function fetchColleges(universityId: string): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client || !universityId) {
    return Promise.resolve([]);
  }
  return run<NamedRow>("colleges", () =>
    client.from("colleges").select("id, name").eq("university_id", universityId).order("name"),
  ).then(toNamedOptions);
}

export function fetchCourses(collegeId: string): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client || !collegeId) {
    return Promise.resolve([]);
  }
  return run<NamedRow>("courses", () =>
    client.from("courses").select("id, name").eq("college_id", collegeId).order("name"),
  ).then(toNamedOptions);
}

export function fetchBranches(courseId: string): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client || !courseId) {
    return Promise.resolve([]);
  }
  return run<NamedRow>("branches", () =>
    client.from("branches").select("id, name").eq("course_id", courseId).order("name"),
  ).then(toNamedOptions);
}

/** Admission batches for a branch, reached through that branch's schemes. */
export async function fetchBatches(branchId: string): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client || !branchId) {
    return [];
  }

  const schemes = await run<{ id: string }>("schemes", () =>
    client.from("schemes").select("id").eq("branch_id", branchId),
  );
  const schemeIds = schemes.map((scheme) => scheme.id);
  if (schemeIds.length === 0) {
    return [];
  }

  const rows = await run<LabelledRow>("admission batches", () =>
    client.from("admission_batches").select("id, label").in("scheme_id", schemeIds).order("label"),
  );
  return toLabelledOptions(rows);
}

export function fetchSemesters(): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client) {
    return Promise.resolve([]);
  }
  return run<LabelledRow>("semesters", () =>
    client.from("semesters").select("id, label").order("number"),
  ).then(toLabelledOptions);
}

/** Subjects taught in a branch for one semester, used by the upload form. */
export function fetchSubjects(branchId: string, semesterId: string): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client || !branchId || !semesterId) {
    return Promise.resolve([]);
  }
  return run<NamedRow>("subjects", () =>
    client
      .from("subjects")
      .select("id, name")
      .eq("branch_id", branchId)
      .eq("semester_id", semesterId)
      .order("name"),
  ).then(toNamedOptions);
}

interface UnitRow {
  id: string;
  number: number | null;
  title: string | null;
}

/** Units of a subject, labelled with their position. */
export function fetchUnits(subjectId: string): Promise<AcademicOption[]> {
  const client = getSupabaseClient();
  if (!client || !subjectId) {
    return Promise.resolve([]);
  }
  return run<UnitRow>("units", () =>
    client.from("units").select("id, number, title").eq("subject_id", subjectId).order("number"),
  ).then((rows) =>
    rows
      .filter((row) => Boolean(row.title))
      .map((row) => ({
        id: row.id,
        label: row.number ? `${row.number}. ${row.title}` : (row.title as string),
      })),
  );
}
