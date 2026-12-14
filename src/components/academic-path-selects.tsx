import { useEffect, useState, type ReactNode } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchBatches,
  fetchBranches,
  fetchColleges,
  fetchCourses,
  fetchSemesters,
  fetchUniversities,
  type AcademicOption,
} from "@/lib/academic-service";

/**
 * Cascading academic-path selector backed by the reference tables.
 *
 * Each level depends on the one above it, so changing a level clears the more
 * specific levels below it. Options load lazily from Supabase; if the project
 * is not reachable the selects simply stay empty.
 */

export interface AcademicSelection {
  universityId: string;
  collegeId: string;
  courseId: string;
  branchId: string;
  batchId: string;
  semesterId: string;
}

interface AcademicPathSelectsProps {
  value: AcademicSelection;
  onChange: (next: AcademicSelection) => void;
  disabled?: boolean;
}

// Radix Select cannot use an empty string as an item value.
const NONE = "none";

function withCurrent(options: AcademicOption[], currentId: string): AcademicOption[] {
  if (!currentId || options.some((option) => option.id === currentId)) {
    return options;
  }
  return [...options, { id: currentId, label: "Current selection" }];
}

export function AcademicPathSelects({ value, onChange, disabled }: AcademicPathSelectsProps) {
  const [universities, setUniversities] = useState<AcademicOption[]>([]);
  const [colleges, setColleges] = useState<AcademicOption[]>([]);
  const [courses, setCourses] = useState<AcademicOption[]>([]);
  const [branches, setBranches] = useState<AcademicOption[]>([]);
  const [batches, setBatches] = useState<AcademicOption[]>([]);
  const [semesters, setSemesters] = useState<AcademicOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchUniversities(), fetchSemesters()]).then(
      ([loadedUniversities, loadedSemesters]) => {
        if (!active) {
          return;
        }
        setUniversities(loadedUniversities);
        setSemesters(loadedSemesters);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!value.universityId) {
      setColleges([]);
      return;
    }
    void fetchColleges(value.universityId).then((rows) => {
      if (active) {
        setColleges(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [value.universityId]);

  useEffect(() => {
    let active = true;
    if (!value.collegeId) {
      setCourses([]);
      return;
    }
    void fetchCourses(value.collegeId).then((rows) => {
      if (active) {
        setCourses(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [value.collegeId]);

  useEffect(() => {
    let active = true;
    if (!value.courseId) {
      setBranches([]);
      return;
    }
    void fetchBranches(value.courseId).then((rows) => {
      if (active) {
        setBranches(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [value.courseId]);

  useEffect(() => {
    let active = true;
    if (!value.branchId) {
      setBatches([]);
      return;
    }
    void fetchBatches(value.branchId).then((rows) => {
      if (active) {
        setBatches(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [value.branchId]);

  const baseDisabled = Boolean(disabled);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="University">
        <OptionSelect
          id="profile-university"
          placeholder="Select university"
          options={withCurrent(universities, value.universityId)}
          value={value.universityId}
          disabled={baseDisabled}
          onSelect={(id) =>
            onChange({
              ...value,
              universityId: id,
              collegeId: "",
              courseId: "",
              branchId: "",
              batchId: "",
            })
          }
        />
      </Field>

      <Field label="College">
        <OptionSelect
          id="profile-college"
          placeholder={value.universityId ? "Select college" : "Select a university first"}
          options={withCurrent(colleges, value.collegeId)}
          value={value.collegeId}
          disabled={baseDisabled || !value.universityId}
          onSelect={(id) =>
            onChange({ ...value, collegeId: id, courseId: "", branchId: "", batchId: "" })
          }
        />
      </Field>

      <Field label="Course">
        <OptionSelect
          id="profile-course"
          placeholder={value.collegeId ? "Select course" : "Select a college first"}
          options={withCurrent(courses, value.courseId)}
          value={value.courseId}
          disabled={baseDisabled || !value.collegeId}
          onSelect={(id) => onChange({ ...value, courseId: id, branchId: "", batchId: "" })}
        />
      </Field>

      <Field label="Branch">
        <OptionSelect
          id="profile-branch"
          placeholder={value.courseId ? "Select branch" : "Select a course first"}
          options={withCurrent(branches, value.branchId)}
          value={value.branchId}
          disabled={baseDisabled || !value.courseId}
          onSelect={(id) => onChange({ ...value, branchId: id, batchId: "" })}
        />
      </Field>

      <Field label="Admission batch">
        <OptionSelect
          id="profile-batch"
          placeholder={value.branchId ? "Select batch" : "Select a branch first"}
          options={withCurrent(batches, value.batchId)}
          value={value.batchId}
          disabled={baseDisabled || !value.branchId}
          onSelect={(id) => onChange({ ...value, batchId: id })}
        />
      </Field>

      <Field label="Current semester">
        <OptionSelect
          id="profile-semester"
          placeholder="Select semester"
          options={withCurrent(semesters, value.semesterId)}
          value={value.semesterId}
          disabled={baseDisabled || loading}
          onSelect={(id) => onChange({ ...value, semesterId: id })}
        />
      </Field>

      {loading ? (
        <p className="text-xs text-muted-foreground sm:col-span-2" role="status">
          Loading academic options…
        </p>
      ) : null}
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

interface OptionSelectProps {
  id: string;
  placeholder: string;
  options: AcademicOption[];
  value: string;
  disabled?: boolean;
  onSelect: (id: string) => void;
}

function OptionSelect({ id, placeholder, options, value, disabled, onSelect }: OptionSelectProps) {
  return (
    <Select
      value={value || NONE}
      onValueChange={(next) => onSelect(next === NONE ? "" : next)}
      disabled={disabled}
    >
      <SelectTrigger id={id} className="h-9 w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Not set</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
