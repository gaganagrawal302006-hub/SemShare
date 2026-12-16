import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";

/**
 * Editable academic profile fields with dependent suggestions.
 * Every field remains free-text so students can enter institutions and
 * programmes that have not yet been added to the shared catalogue.
 */
export interface AcademicSelection {
  university: string;
  college: string;
  course: string;
  branch: string;
  batch: string;
  semester: string;
}

interface AcademicPathSelectsProps {
  value: AcademicSelection;
  onChange: (next: AcademicSelection) => void;
  disabled?: boolean;
}

const UNIVERSITY_OPTIONS = [
  "Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal",
];

const COLLEGES_BY_UNIVERSITY: Record<string, string[]> = {
  rgpv: [
    "Aditya College of Technology & Science (ACTS), Satna",
    "Lakshmi Narain College of Technology (LNCT), Bhopal",
    "Vindhya Institute of Technology & Science (VITS), Satna",
    "Samrat Ashok Technological Institute (SATI), Vidisha",
  ],
};

const COURSES_BY_COLLEGE: Record<string, string[]> = {
  acts: ["B.Tech", "M.Tech"],
  lnct: ["B.Tech", "M.Tech", "MCA"],
  vits: ["B.Tech", "Diploma"],
  sati: ["B.Tech", "M.Tech", "MCA", "MBA"],
};

const BRANCHES_BY_COURSE: Record<string, string[]> = {
  "b.tech": [
    "Computer Science and Engineering",
    "CSE (Artificial Intelligence and Machine Learning)",
    "CSE (Artificial Intelligence and Data Science)",
    "Information Technology",
    "Artificial Intelligence and Machine Learning",
    "Artificial Intelligence and Data Science",
    "Computer Science and Engineering (Blockchain Technology)",
    "Computer Science and Engineering (Internet of Things)",
    "Electronics and Communication Engineering",
    "Electronics and Instrumentation Engineering",
    "Electrical Engineering",
    "Electrical and Electronics Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Mining Engineering",
    "Fire Technology and Safety",
    "Agriculture Technology",
  ],
  "m.tech": [
    "Computer Science and Engineering",
    "Energy Technology",
    "Machine Design",
    "Structural Engineering",
    "Mining Engineering",
    "Construction Technology and Management",
    "Power Electronics",
    "Thermal Engineering",
    "VLSI Design",
  ],
  mca: ["Master of Computer Applications"],
  diploma: [
    "Computer Science and Engineering",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Mining and Mine Surveying",
  ],
  bca: ["Computer Applications"],
  mba: ["Master of Business Administration"],
};

const FIELDS: { key: keyof AcademicSelection; label: string; placeholder: string }[] = [
  { key: "university", label: "University", placeholder: "Choose or type your university" },
  { key: "college", label: "College", placeholder: "Select a university first" },
  { key: "course", label: "Course", placeholder: "Select a college first" },
  { key: "branch", label: "Branch", placeholder: "Select a course first" },
  { key: "batch", label: "Admission batch", placeholder: "e.g. 2025-2029" },
  { key: "semester", label: "Current semester", placeholder: "Choose your current semester" },
];

function keyOf(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function collegeKey(value: string): string {
  const name = keyOf(value);
  if (name.includes("acts") || name.includes("aditya college")) return "acts";
  if (name.includes("lnct") || name.includes("lakshmi narain")) return "lnct";
  if (name.includes("vits") || name.includes("vindhya institute")) return "vits";
  if (name.includes("sati") || name.includes("samrat ashok")) return "sati";
  return "";
}

function courseKey(value: string): string {
  const name = keyOf(value);
  if (name === "b tech" || name === "btech") return "b.tech";
  if (name === "m tech" || name === "mtech") return "m.tech";
  return name;
}

function semesterCount(course: string): number {
  switch (courseKey(course)) {
    case "b.tech": return 8;
    case "m.tech":
    case "mca":
    case "mba": return 4;
    case "diploma": return 6;
    case "bca": return 6;
    default: return 12;
  }
}

function batchOptions(course: string): string[] {
  const years = courseKey(course) === "b.tech" ? 4
    : courseKey(course) === "diploma" || courseKey(course) === "bca" ? 3 : 2;
  return Array.from({ length: 12 }, (_, index) => {
    const start = 2020 + index;
    return `${start}-${start + years}`;
  });
}

function suggestionsFor(
  key: keyof AcademicSelection,
  value: AcademicSelection,
): string[] {
  switch (key) {
    case "university":
      return UNIVERSITY_OPTIONS;
    case "college": {
      const university = keyOf(value.university);
      return university.includes("rgpv") || university.includes("rajiv gandhi")
        ? COLLEGES_BY_UNIVERSITY.rgpv
        : [];
    }
    case "course": {
      const college = collegeKey(value.college);
      return college ? COURSES_BY_COLLEGE[college] : ["B.Tech", "M.Tech", "MCA", "Diploma", "BCA", "MBA"];
    }
    case "branch": {
      const college = collegeKey(value.college);
      const course = courseKey(value.course);
      if (college === "sati" && course === "b.tech") {
        return [
          "Computer Science and Engineering",
          "Computer Science and Engineering (Blockchain Technology)",
          "Computer Science and Engineering (Internet of Things)",
          "Computer Science and Engineering (Artificial Intelligence and Data Science)",
          "Information Technology",
          "Electronics and Communication Engineering",
          "Electronics and Instrumentation Engineering",
          "Electrical Engineering",
          "Mechanical Engineering",
          "Civil Engineering",
          "Agricultural Engineering",
        ];
      }
      return BRANCHES_BY_COURSE[course] ?? [];
    }
    case "batch":
      return batchOptions(value.course);
    case "semester":
      return Array.from(
        { length: semesterCount(value.course) },
        (_, index) => `Semester ${index + 1}`,
      );
  }
}

const NEXT_FIELDS: Record<keyof AcademicSelection, (keyof AcademicSelection)[]> = {
  university: ["college", "course", "branch", "batch", "semester"],
  college: ["course", "branch", "batch", "semester"],
  course: ["branch", "batch", "semester"],
  branch: [],
  batch: [],
  semester: [],
};

export function AcademicPathSelects({ value, onChange, disabled }: AcademicPathSelectsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => {
        const listId = `profile-${field.key}-options`;
        const suggestions = suggestionsFor(field.key, value);
        const dependsOn = field.key === "college" ? !value.university.trim()
          : field.key === "course" ? !value.college.trim()
          : field.key === "branch" ? !value.course.trim()
          : false;
        return (
          <Field key={field.key} label={field.label}>
            <Input
              id={`profile-${field.key}`}
              list={listId}
              value={value[field.key]}
              placeholder={dependsOn ? FIELDS.find((item) => item.key === field.key)?.placeholder : field.placeholder}
              autoComplete="off"
              disabled={disabled || dependsOn}
              onChange={(event) => {
                const next = { ...value, [field.key]: event.target.value };
                for (const dependent of NEXT_FIELDS[field.key]) {
                  next[dependent] = "";
                }
                onChange(next);
              }}
            />
            <datalist id={listId}>
              {suggestions.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </Field>
        );
      })}
      <p className="text-xs text-muted-foreground sm:col-span-2">
        Options update based on your previous selections. You can still type a custom value
        whenever your university, college, course or branch is not listed.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
