import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";

/**
 * Editable academic profile fields with dependent suggestions.
 * Suggestions are limited to programmes supported by the selected institution.
 * Students can still type any value if their option is not in the list.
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
  semesterLabel?: string;
}

const UNIVERSITY_OPTIONS = [
  "Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal",
  "AKS University, Satna",
  "Awadhesh Pratap Singh University (APSU), Rewa",
];

const COLLEGES_BY_UNIVERSITY: Record<string, string[]> = {
  rgpv: [
    "Aditya College of Technology & Science (ACTS), Satna",
    "Lakshmi Narain College of Technology (LNCT), Bhopal",
    "Vindhya Institute of Technology & Science (VITS), Satna",
    "Samrat Ashok Technological Institute (SATI), Vidisha",
    "Jawaharlal Nehru College of Technology, Rewa",
  ],
  aks: ["AKS University Main Campus, Satna"],
  apsu: [
    "Government Model Science College, Rewa",
    "Government College, Gurh, Rewa",
    "Rewa Institute of Technology, Ratahara, Rewa",
    "Unique College of Technology, Rewa",
    "Jawaharlal Nehru College of Technology, Rewa",
  ],
};

const COURSES_BY_COLLEGE: Record<string, string[]> = {
  acts: ["B.Tech", "M.Tech"],
  lnct: ["B.Tech", "M.Tech", "MCA"],
  vits: ["B.Tech", "Diploma"],
  sati: ["B.Tech", "M.Tech", "MCA", "MBA"],
  aks_main: ["B.Tech", "Diploma", "M.Tech", "BCA", "B.Sc. (IT)", "MCA"],
  // JNCT's official site identifies its MBA with APSU; its engineering
  // programmes are listed under RGPV instead.
  jnct_apsu: ["MBA"],
  jnct_rg: ["B.Tech", "M.Tech", "Diploma"],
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
  diploma: [
    "Computer Science and Engineering",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Mining and Mine Surveying",
    "Cement Technology",
    "Agriculture Engineering",
  ],
  mca: ["Master of Computer Applications"],
  bca: ["Computer Applications"],
  "b.sc. it": ["Information Technology"],
  mba: ["Management"],
};

const AKS_BTECH_BRANCHES = [
  "Computer Science Engineering",
  "Computer Science Engineering (Artificial Intelligence & Data Science)",
  "Computer Science Engineering (Cyber Security)",
  "Computer Science Engineering (Artificial Intelligence & Machine Learning)",
  "Civil Engineering",
  "Cement Technology",
  "Mining Engineering",
  "Electrical Engineering",
  "Mechanical Engineering",
];

const FIELDS: { key: keyof AcademicSelection; label: string; placeholder: string }[] = [
  { key: "university", label: "University", placeholder: "Choose or type your university" },
  { key: "college", label: "College / Faculty", placeholder: "Select a university first" },
  { key: "course", label: "Course", placeholder: "Select a college first" },
  { key: "branch", label: "Branch / Specialisation", placeholder: "Select a course first" },
  { key: "batch", label: "Admission batch", placeholder: "e.g. 2025-2029" },
  { key: "semester", label: "Current semester", placeholder: "Choose your current semester" },
];

function textValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function keyOf(value: unknown): string {
  return textValue(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function universityKey(value: unknown): string {
  const name = keyOf(value);
  if (name.includes("rgpv") || name.includes("rajiv gandhi")) return "rgpv";
  if (name.includes("aks")) return "aks";
  if (name.includes("apsu") || name.includes("awadhesh pratap")) return "apsu";
  return "";
}

function collegeKey(value: unknown, university: unknown): string {
  const name = keyOf(value);
  const selectedUniversity = universityKey(university);

  if (name.includes("acts") || name.includes("aditya college")) return "acts";
  if (name.includes("lnct") || name.includes("lakshmi narain")) return "lnct";
  if (name.includes("vits") || name.includes("vindhya institute")) return "vits";
  if (name.includes("sati") || name.includes("samrat ashok")) return "sati";
  if (name.includes("aks university main campus")) return "aks_main";
  if (name.includes("jawaharlal nehru college of technology")) {
    return selectedUniversity === "apsu" ? "jnct_apsu" : "jnct_rg";
  }
  if (name.includes("government model science college")) return "apsu_model_science";
  if (name.includes("government college gurh")) return "apsu_gurh";
  if (name.includes("rewa institute of technology")) return "apsu_rewa_tech";
  if (name.includes("unique college of technology")) return "apsu_unique_tech";
  return "";
}

function courseKey(value: unknown): string {
  const name = keyOf(value);
  if (name === "b tech" || name === "btech") return "b.tech";
  if (name === "m tech" || name === "mtech") return "m.tech";
  if (name === "b sc it" || name === "bsc it" || name === "b sc information technology") return "b.sc. it";
  if (name === "b sc" || name === "bsc") return "b.sc";
  if (name === "b a" || name === "ba") return "b.a";
  if (name === "b com" || name === "bcom") return "b.com";
  if (name === "b ed" || name === "bed") return "b.ed";
  if (name === "bca") return "bca";
  if (name === "mca") return "mca";
  if (name === "mba") return "mba";
  if (name === "diploma" || name === "polytechnic diploma") return "diploma";
  return name;
}

function semesterCount(course: string): number {
  switch (courseKey(course)) {
    case "b.tech": return 8;
    case "m.tech":
    case "mca":
    case "mba":
    case "b.ed": return 4;
    case "diploma": return 6;
    case "bca":
    case "b.sc. it":
    case "b.sc":
    case "b.a":
    case "b.com": return 6;
    default: return 8;
  }
}

function batchOptions(course: string): string[] {
  const key = courseKey(course);
  const years = key === "b.tech" ? 4
    : key === "diploma" || key === "bca" || key === "b.sc. it" ? 3
    : key === "m.tech" || key === "mca" || key === "mba" ? 2
    : 3;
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
    case "college":
      return COLLEGES_BY_UNIVERSITY[universityKey(value.university)] ?? [];
    case "course": {
      const college = collegeKey(value.college, value.university);
      if (college) return COURSES_BY_COLLEGE[college] ?? [];
      return [
        "B.Tech", "M.Tech", "Diploma", "BCA", "B.Sc. (IT)", "MCA",
        "B.A.", "B.Sc.", "B.Com.", "BBA", "MBA", "B.Ed.", "M.A.", "M.Sc.", "M.Com.",
      ];
    }
    case "branch": {
      const college = collegeKey(value.college, value.university);
      const course = courseKey(value.course);
      if (college === "aks_main" && course === "b.tech") return AKS_BTECH_BRANCHES;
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

export function AcademicPathSelects({
  value,
  onChange,
  disabled,
  semesterLabel,
}: AcademicPathSelectsProps) {
  // Older upload/profile state can contain missing values. Normalise them
  // before calling string methods so one incomplete field never crashes the form.
  const safeValue: AcademicSelection = {
    university: textValue(value?.university),
    college: textValue(value?.college),
    course: textValue(value?.course),
    branch: textValue(value?.branch),
    batch: textValue(value?.batch),
    semester: textValue(value?.semester),
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => {
        const listId = `profile-${field.key}-options`;
        const suggestions = suggestionsFor(field.key, safeValue);
        const dependsOn =
          (field.key === "college" && !keyOf(safeValue.university)) ||
          (field.key === "course" && !keyOf(safeValue.college)) ||
          (field.key === "branch" && !keyOf(safeValue.course));
        const label = field.key === "semester" ? semesterLabel ?? field.label : field.label;
        const maxLength =
          field.key === "course" ? 120
          : field.key === "batch" || field.key === "semester" ? 40
          : 160;

        return (
          <Field key={field.key} label={label}>
            <Input
              id={`profile-${field.key}`}
              list={listId}
              value={safeValue[field.key]}
              maxLength={maxLength}
              placeholder={field.placeholder}
              autoComplete="off"
              disabled={disabled || dependsOn}
              onChange={(event) => {
                const next = { ...safeValue, [field.key]: event.target.value };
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
        Options update according to your university, college and course. You can type your own
        details whenever an institution or programme is not listed.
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
