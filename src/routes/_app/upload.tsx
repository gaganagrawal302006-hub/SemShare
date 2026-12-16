import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, FileUp, Info, Loader2, Upload } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AccountPage } from "@/components/account-page";
import { AcademicPathSelects, type AcademicSelection } from "@/components/academic-path-selects";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchSubjects,
  fetchUnits,
  resolveAcademicPath,
  type AcademicOption,
  type ResolvedAcademicPath,
} from "@/lib/academic-service";
import { useAuth } from "@/lib/auth-context";
import { formatFileSize, RESOURCE_TYPES, type ResourceType } from "@/lib/resource-data";
import { useCreateResource } from "@/lib/resource-queries";
import {
  DB_RESOURCE_TYPES,
  MAX_RESOURCE_FILE_BYTES,
  validateExternalUrl,
  validateResourceFile,
} from "@/lib/resources-service";

export const Route = createFileRoute("/_app/upload")({
  head: () => ({
    meta: [
      { title: "Upload a resource — SemShare" },
      {
        name: "description",
        content:
          "Share study material with your college: upload a PDF, add its academic context, then publish it to the SemShare library.",
      },
    ],
  }),
  component: UploadRoute,
});

const LINK_TYPE: ResourceType = "YouTube Video/Playlist";
const NONE = "none";

function UploadRoute() {
  return (
    <AccountPage
      eyebrow="Contribute"
      title="Upload a resource"
      description="Add study material to SemShare. Files are uploaded to private storage and stay invisible to others until you publish them."
    >
      <UploadForm />
    </AccountPage>
  );
}

const EMPTY_SELECTION: AcademicSelection = {
  university: "",
  college: "",
  course: "",
  branch: "",
  batch: "",
  semester: "",
};

const EMPTY_RESOLVED_ACADEMIC: ResolvedAcademicPath = {
  universityId: null,
  collegeId: null,
  courseId: null,
  branchId: null,
  batchId: null,
  semesterId: null,
};

function UploadForm() {
  const { user, profile } = useAuth();
  const createMutation = useCreateResource();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ResourceType>("Notes");
  const [academic, setAcademic] = useState<AcademicSelection>(EMPTY_SELECTION);
  const [resolvedAcademic, setResolvedAcademic] = useState<ResolvedAcademicPath>(
    EMPTY_RESOLVED_ACADEMIC,
  );
  const [subjectId, setSubjectId] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [unitId, setUnitId] = useState("");
  const [unitName, setUnitName] = useState("");
  const [subjects, setSubjects] = useState<AcademicOption[]>([]);
  const [units, setUnits] = useState<AcademicOption[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState("");

  const isLink = type === LINK_TYPE;
  const uploading = createMutation.isPending;

  // Start from the academic path the student already saved on their profile.
  useEffect(() => {
    if (!profile) {
      return;
    }
    setAcademic((current) => ({
      university: current.university || profile.academic.university || "",
      college: current.college || profile.academic.college || "",
      course: current.course || profile.academic.course || "",
      branch: current.branch || profile.academic.branch || "",
      batch: current.batch || profile.academic.batch || "",
      semester: current.semester || profile.academic.semester || "",
    }));
  }, [profile]);

  // Resolve editable academic labels to catalogue IDs where available. The
  // selected resource semester is independent of the student's current profile semester.
  useEffect(() => {
    let active = true;
    void resolveAcademicPath(academic)
      .then((resolved) => {
        if (active) setResolvedAcademic(resolved);
      })
      .catch(() => {
        if (active) setResolvedAcademic(EMPTY_RESOLVED_ACADEMIC);
      });
    return () => {
      active = false;
    };
  }, [academic]);

  useEffect(() => {
    let active = true;
    if (!resolvedAcademic.branchId || !resolvedAcademic.semesterId) {
      setSubjects([]);
      return;
    }
    void fetchSubjects(resolvedAcademic.branchId, resolvedAcademic.semesterId).then((rows) => {
      if (active) setSubjects(rows);
    });
    return () => {
      active = false;
    };
  }, [resolvedAcademic.branchId, resolvedAcademic.semesterId]);

  useEffect(() => {
    let active = true;
    if (!subjectId) {
      setUnits([]);
      return;
    }
    void fetchUnits(subjectId).then((rows) => {
      if (active) {
        setUnits(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [subjectId]);

  const profileIncomplete = Boolean(profile) && !profile?.academic.semester;

  const onFileChange = (nextFile: File | null) => {
    setError("");
    setCreatedId("");
    if (!nextFile) {
      setFile(null);
      return;
    }
    const validation = validateResourceFile(nextFile);
    if (!validation.ok) {
      setFile(null);
      setError(validation.message);
      return;
    }
    setFile(nextFile);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setCreatedId("");

    if (!user) {
      setError("Sign in again before uploading.");
      return;
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError("Give the resource a title of at least 3 characters.");
      return;
    }
    if (isLink) {
      const urlCheck = validateExternalUrl(externalUrl);
      if (!urlCheck.ok) {
        setError(urlCheck.message);
        return;
      }
    } else if (!file) {
      setError("Choose the PDF you want to share.");
      return;
    }
    if (!subjectName.trim()) {
      setError("Enter or select the subject this material belongs to.");
      return;
    }

    setProgress(file ? 0 : null);
    try {
      const id = await createMutation.mutateAsync({
        input: {
          ownerId: user.id,
          title: trimmedTitle,
          description: description.trim(),
          resourceType: DB_RESOURCE_TYPES[type],
          universityId: resolvedAcademic.universityId,
          collegeId: resolvedAcademic.collegeId,
          courseId: resolvedAcademic.courseId,
          branchId: resolvedAcademic.branchId,
          batchId: resolvedAcademic.batchId,
          semesterId: resolvedAcademic.semesterId,
          subjectId: subjectId || null,
          unitId: unitId || null,
          externalUrl: isLink ? externalUrl.trim() : null,
          universityLabel: academic.university.trim() || null,
          collegeLabel: academic.college.trim() || null,
          courseLabel: academic.course.trim() || null,
          branchLabel: academic.branch.trim() || null,
          batchLabel: academic.batch.trim() || null,
          semesterLabel: academic.semester.trim() || null,
          subjectLabel: subjectName.trim(),
          unitLabel: unitName.trim() || null,
        },
        file: isLink ? null : file,
        onProgress: setProgress,
      });
      setCreatedId(id);
      setTitle("");
      setDescription("");
      setFile(null);
      setExternalUrl("");
      setSubjectId("");
      setSubjectName("");
      setUnitId("");
      setUnitName("");
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "The upload could not be completed.",
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <form
        className="space-y-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6"
        onSubmit={onSubmit}
      >
        {error ? (
          <Alert variant="destructive">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertTitle>Upload failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {createdId ? (
          <Alert>
            <CheckCircle2 className="size-4" aria-hidden="true" />
            <AlertTitle>Upload complete</AlertTitle>
            <AlertDescription>
              Your file is saved as a draft. Publish it when you are ready for other students to
              find it.{" "}
              <Link
                to="/resource/$id"
                params={{ id: createdId }}
                className="font-medium underline underline-offset-4"
              >
                Open the resource
              </Link>
            </AlertDescription>
          </Alert>
        ) : null}

        {profileIncomplete ? (
          <Alert>
            <Info className="size-4" aria-hidden="true" />
            <AlertDescription>
              Your profile has no semester yet.{" "}
              <Link to="/profile" className="font-medium underline underline-offset-4">
                Complete your profile
              </Link>{" "}
              so future uploads are filled in for you.
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="upload-title">Title</Label>
            <Input
              id="upload-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Data structures — unit 3 revision notes"
              maxLength={200}
              required
              disabled={uploading}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="upload-description">Description</Label>
            <textarea
              id="upload-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="What does this cover, and who is it for?"
              disabled={uploading}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="upload-type">Resource type</Label>
            <Select
              value={type}
              onValueChange={(value) => {
                setType(value as ResourceType);
                setError("");
              }}
              disabled={uploading}
            >
              <SelectTrigger id="upload-type" className="h-9 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RESOURCE_TYPES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLink ? (
          <div className="space-y-1.5">
            <Label htmlFor="upload-url">YouTube link</Label>
            <Input
              id="upload-url"
              type="url"
              value={externalUrl}
              onChange={(event) => setExternalUrl(event.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
              disabled={uploading}
            />
            <p className="text-xs text-muted-foreground">
              Only https YouTube links can be shared as link resources.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="upload-file">PDF file</Label>
            <Input
              id="upload-file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
              disabled={uploading}
              className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-secondary-foreground"
            />
            {file ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <FileUp className="size-3.5" aria-hidden="true" />
                {file.name} · {formatFileSize(file.size)}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                PDF only, up to {formatFileSize(MAX_RESOURCE_FILE_BYTES)}.
              </p>
            )}
          </div>
        )}

        {progress !== null ? (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground" role="status" aria-live="polite">
              {progress < 100 ? `Uploading… ${progress}%` : "Upload finished — saving the record…"}
            </p>
          </div>
        ) : null}

        <div className="space-y-3 border-t border-border pt-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Academic context</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              This is what lets other students find the resource. It starts from your profile,
              but you can change it for this upload. Choose the semester the material belongs to;
              changing it here does not change your profile's current semester.
            </p>
          </div>

          <AcademicPathSelects
            value={academic}
            onChange={(next) => {
              setAcademic(next);
              setSubjectId("");
              setSubjectName("");
              setUnitId("");
              setUnitName("");
            }}
            semesterLabel="Resource semester"
            disabled={uploading}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="upload-subject">Subject</Label>
              <Select
                value={subjectId || NONE}
                onValueChange={(value) => {
                  const nextId = value === NONE ? "" : value;
                  const selected = subjects.find((option) => option.id === nextId);
                  setSubjectId(nextId);
                  setSubjectName(selected?.label ?? "");
                  setUnitId("");
                  setUnitName("");
                }}
                disabled={uploading || !resolvedAcademic.branchId || !resolvedAcademic.semesterId}
              >
                <SelectTrigger id="upload-subject" className="h-9 w-full">
                  <SelectValue placeholder="Choose a listed subject, or type it below" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Type a subject manually</SelectItem>
                  {subjects.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="upload-subject-name"
                value={subjectName}
                onChange={(event) => {
                  const nextName = event.target.value;
                  setSubjectName(nextName);
                  if (subjectId && subjects.find((option) => option.id === subjectId)?.label !== nextName) {
                    setSubjectId("");
                  }
                  setUnitId("");
                  setUnitName("");
                }}
                placeholder="Enter the subject name"
                maxLength={160}
                required
                disabled={uploading}
              />
              {resolvedAcademic.branchId && resolvedAcademic.semesterId && subjects.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No subjects are in the catalogue yet for this branch and semester. Type the subject name above.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Required. You can select a listed subject or type a custom one.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="upload-unit">Unit (optional)</Label>
              <Select
                value={unitId || NONE}
                onValueChange={(value) => {
                  const nextId = value === NONE ? "" : value;
                  const selected = units.find((option) => option.id === nextId);
                  setUnitId(nextId);
                  setUnitName(selected?.label ?? "");
                }}
                disabled={uploading || !subjectId}
              >
                <SelectTrigger id="upload-unit" className="h-9 w-full">
                  <SelectValue placeholder="Choose a listed unit, or type it below" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Type a unit manually / leave blank</SelectItem>
                  {units.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="upload-unit-name"
                value={unitName}
                onChange={(event) => {
                  const nextName = event.target.value;
                  setUnitName(nextName);
                  if (unitId && units.find((option) => option.id === unitId)?.label !== nextName) {
                    setUnitId("");
                  }
                }}
                placeholder="e.g. Unit 3 — Trees"
                maxLength={160}
                disabled={uploading}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-5">
          <Button type="submit" disabled={uploading}>
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {uploading ? "Uploading…" : "Upload resource"}
          </Button>
          <Button asChild variant="outline">
            <Link to="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      </form>

      <aside className="space-y-6">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground">What happens next</h2>
          <ol className="mt-3 space-y-3 text-sm text-muted-foreground">
            <li>
              <span className="font-medium text-foreground">1. Upload.</span> The PDF goes to
              private storage under your account.
            </li>
            <li>
              <span className="font-medium text-foreground">2. Draft.</span> The resource is saved
              as a draft only you can see.
            </li>
            <li>
              <span className="font-medium text-foreground">3. Publish.</span> Publishing makes it
              visible in the library and to other students.
            </li>
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Downloads always use short-lived signed links, so private files are never public.
          </p>
        </div>
      </aside>
    </div>
  );
}
