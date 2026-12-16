import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";

/**
 * Editable academic profile fields with suggestions.
 *
 * Students can choose a suggested value or type their own university,
 * college, course, branch, admission batch or semester.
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

const SUGGESTIONS: Record<keyof AcademicSelection, string[]> = {
  university: [
    "Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal",
  ],
  college: [
    "Aditya College of Technology & Science (ACTS), Satna",
    "Lakshmi Narain College of Technology (LNCT), Bhopal",
    "Vindhya Institute of Technology & Science (VITS), Satna",
    "Samrat Ashok Technological Institute (SATI), Vidisha",
  ],
  course: ["B.Tech", "M.Tech", "MCA", "Diploma", "BCA", "MBA"],
  branch: [
    "Computer Science and Engineering",
    "CSE (Artificial Intelligence and Machine Learning)",
    "CSE (Artificial Intelligence and Data Science)",
    "Information Technology",
    "Artificial Intelligence and Machine Learning",
    "Electronics and Communication Engineering",
    "Electrical Engineering",
    "Electrical and Electronics Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Mining Engineering",
  ],
  batch: Array.from({ length: 12 }, (_, index) => `${2020 + index}-${2024 + index}`),
  semester: Array.from({ length: 12 }, (_, index) => `Semester ${index + 1}`),
};

const FIELDS: { key: keyof AcademicSelection; label: string; placeholder: string }[] = [
  { key: "university", label: "University", placeholder: "Choose or type your university" },
  { key: "college", label: "College", placeholder: "Choose or type your college" },
  { key: "course", label: "Course", placeholder: "e.g. B.Tech" },
  { key: "branch", label: "Branch", placeholder: "Choose or type your branch" },
  { key: "batch", label: "Admission batch", placeholder: "e.g. 2025-2029" },
  { key: "semester", label: "Current semester", placeholder: "e.g. Semester 3" },
];

export function AcademicPathSelects({ value, onChange, disabled }: AcademicPathSelectsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => {
        const listId = `profile-${field.key}-options`;
        return (
          <Field key={field.key} label={field.label}>
            <Input
              id={`profile-${field.key}`}
              list={listId}
              value={value[field.key]}
              placeholder={field.placeholder}
              autoComplete="off"
              disabled={disabled}
              onChange={(event) =>
                onChange({ ...value, [field.key]: event.target.value })
              }
            />
            <datalist id={listId}>
              {SUGGESTIONS[field.key].map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </Field>
        );
      })}
      <p className="text-xs text-muted-foreground sm:col-span-2">
        Select a suggestion or type your own details if your institution or course is not listed.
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
