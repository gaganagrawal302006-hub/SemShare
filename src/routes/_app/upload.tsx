import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, BookOpen, FileUp, Info, Loader2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { AccountPage } from "@/components/account-page";
import { AcademicPathSelects, type AcademicSelection } from "@/components/academic-path-selects";
import { SearchableInput } from "@/components/searchable-input";
import { SearchableTextarea } from "@/components/searchable-textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { useCreateResource, usePublishedResources } from "@/lib/resource-queries";
import {
  DB_RESOURCE_TYPES,
  MAX_RESOURCE_FILE_BYTES,
  validateExternalUrl,
  validateResourceFile,
  type DbResourceStatus,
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

function normaliseOptionLabel(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

function findMatchingOption(
  options: AcademicOption[],
  value: string,
): AcademicOption | undefined {
  const target = normaliseOptionLabel(value);
  return target
    ? options.find((option) => normaliseOptionLabel(option.label) === target)
    : undefined;
}

/**
 * Honest post-submission feedback, driven by the status the database actually
 * stored so the message never claims a publication that did not happen.
 */
function uploadResultFeedback(status: DbResourceStatus | ""): { title: string; body: string } {
  if (status === "published") {
    return {
      title: "Published successfully",
      body: "Your resource is now live in the library and visible to other students.",
    };
  }
  if (status === "pending_review") {
    return {
      title: "Submitted for review",
      body: "Your resource is queued for review and will appear in the library once it is approved.",
    };
  }
  return {
    title: "Saved as draft",
    body: "Your file is saved as a draft only you can see. Publish it when you are ready for other students to find it.",
  };
}

function UploadRoute() {
  return (
    <AccountPage
      eyebrow="Contribute"
      title="Upload a resource"
      description="Add study material to SemShare. Save it as a private draft, or publish it to the library right away."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2">
        <p className="text-xs text-muted-foreground">New here? Learn how drafts and publishing work before sharing.</p>
        <Button asChild size="sm" variant="ghost"><Link to="/guide"><BookOpen className="size-3.5" /> How to use SemShare</Link></Button>
      </div>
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
  const { resources: publishedResources } = usePublishedResources(user?.id ?? null);

  // Reuse real published library content for helpful, optional upload suggestions.
  const titleSuggestions = useMemo(
    () => [...new Set(publishedResources.map((resource) => resource.title.trim()).filter(Boolean))].slice(0, 100),
    [publishedResources],
  );
  const descriptionSuggestions = useMemo(
    () => [...new Set(publishedResources.map((resource) => resource.description.trim()).filter(Boolean))].slice(0, 60),
    [publishedResources],
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ResourceType>("Notes");
  const [academic, setAcademic] = useState<AcademicSelection>(EMPTY_SELECTION);
  const [resolvedAcademic, setResolvedAcademic] = useState<ResolvedAcademicPath>(
    EMPTY_RESOLVED_ACADEMIC,
  );
  const [subjectName, setSubjectName] = useState("");
  const [unitName, setUnitName] = useState("");
  const [subjects, setSubjects] = useState<AcademicOption[]>([]);
  const [units, setUnits] = useState<AcademicOption[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ id: string; status: DbResourceStatus | "" } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [uploadCancelled, setUploadCancelled] = useState(false);
  const uploadAbortController = useRef<AbortController | null>(null);
  // Which button started the in-flight upload, only so the right button can show
  // its spinner. The publish decision itself comes from the submit event, never
  // from this state.
  const [pendingVisibility, setPendingVisibility] = useState<"draft" | "publish" | null>(null);

  const isLink = type === LINK_TYPE;
  const uploading = createMutation.isPending;
  const matchedSubject = findMatchingOption(subjects, subjectName);
  const matchedUnit = findMatchingOption(units, unitName);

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
    if (!matchedSubject?.id) {
      setUnits([]);
      return;
    }
    void fetchUnits(matchedSubject.id).then((rows) => {
      if (active) setUnits(rows);
    });
    return () => {
      active = false;
    };
  }, [matchedSubject?.id]);

  const profileIncomplete = Boolean(profile) && !profile?.academic.semester;

  const onFileChange = (nextFile: File | null) => {
    setError("");
    setCreated(null);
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
    setCreated(null);
    setUploadCancelled(false);

    // Read the chosen visibility from the submit event's submitter rather than
    // from React state, which would still hold its previous value when this
    // handler runs. Enter-to-submit falls back to the first button (draft).
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const shouldPublish = submitter?.value === "publish";
    setPendingVisibility(shouldPublish ? "publish" : "draft");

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

    const abortController = new AbortController();
    uploadAbortController.current = abortController;
    setProgress(file ? 0 : null);
    try {
      const result = await createMutation.mutateAsync({
        input: {
          ownerId: user.id,
          title: trimmedTitle,
          description: description.trim(),
          resourceType: DB_RESOURCE_TYPES[type],
          publish: shouldPublish,
          universityId: resolvedAcademic.universityId,
          collegeId: resolvedAcademic.collegeId,
          courseId: resolvedAcademic.courseId,
          branchId: resolvedAcademic.branchId,
          batchId: resolvedAcademic.batchId,
          semesterId: resolvedAcademic.semesterId,
          subjectId: matchedSubject?.id ?? null,
          unitId: matchedUnit?.id ?? null,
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
        signal: abortController.signal,
      });
      setCreated({ id: result.id, status: result.status });
      setTitle("");
      setDescription("");
      setFile(null);
      setExternalUrl("");
      setSubjectName("");
      setUnitName("");
    } catch (submitError) {
      if (submitError instanceof DOMException && submitError.name === "AbortError") {
        setUploadCancelled(true);
      } else {
        setError(
          submitError instanceof Error ? submitError.message : "The upload could not be completed.",
        );
      }
    } finally {
      uploadAbortController.current = null;
      setConfirmCancel(false);
      setProgress(null);
      setPendingVisibility(null);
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

        <Dialog open={Boolean(created)} onOpenChange={(open) => { if (!open) setCreated(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{created ? uploadResultFeedback(created.status).title : "Upload complete"}</DialogTitle>
              <DialogDescription>
                {created ? uploadResultFeedback(created.status).body : ""}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col-reverse sm:flex-row">
              <Button type="button" variant="outline" onClick={() => setCreated(null)}>Close</Button>
              {created ? (
                <Button asChild>
                  <Link to="/resource/$id" params={{ id: created.id }}>Open resource</Link>
                </Button>
              ) : null}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={uploadCancelled} onOpenChange={setUploadCancelled}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload cancelled</DialogTitle>
              <DialogDescription>
                Your upload was cancelled. No resource was saved or published.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" onClick={() => setUploadCancelled(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={confirmCancel} onOpenChange={setConfirmCancel}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel this upload?</DialogTitle>
              <DialogDescription>
                The file upload will stop. Your resource will not be saved as a draft or published.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col-reverse sm:flex-row">
              <Button type="button" variant="outline" onClick={() => setConfirmCancel(false)}>
                Continue uploading
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setConfirmCancel(false);
                  uploadAbortController.current?.abort();
                }}
              >
                Yes, cancel upload
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={uploading}>
          <DialogContent
            className="sm:max-w-md"
            onEscapeKeyDown={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
          >
            <DialogHeader className="items-center text-center">
              <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Loader2 className="size-6 animate-spin" aria-hidden="true" />
              </div>
              <DialogTitle>
                {pendingVisibility === "publish" ? "Publishing your resource" : "Saving your draft"}
              </DialogTitle>
              <DialogDescription>
                {pendingVisibility === "publish"
                  ? "Your resource is being uploaded and published to the library."
                  : "Your resource is being uploaded and saved privately as a draft."}
                {" "}Please keep this window open until the process finishes.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              {progress !== null ? (
                <>
                  <p className="text-center font-display text-4xl font-semibold tabular-nums text-foreground">
                    {progress}%
                  </p>
                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label="File upload progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-center text-sm text-muted-foreground" role="status" aria-live="polite">
                    {progress < 100
                      ? "Uploading your PDF…"
                      : "File uploaded. Saving the resource details…"}
                  </p>
                </>
              ) : (
                <>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
                  </div>
                  <p className="text-center text-sm text-muted-foreground" role="status" aria-live="polite">
                    Saving your resource details…
                  </p>
                </>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConfirmCancel(true)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
            <SearchableInput
              id="upload-title"
              value={title}
              options={titleSuggestions}
              onValueChange={setTitle}
              placeholder="e.g. Data structures — unit 3 revision notes"
              maxLength={200}
              required
              disabled={uploading}
              autoComplete="off"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="upload-description">Description</Label>
            <SearchableTextarea
              id="upload-description"
              value={description}
              options={descriptionSuggestions}
              onValueChange={setDescription}
              rows={3}
              maxLength={2000}
              placeholder="What does this cover, and who is it for?"
              disabled={uploading}
              autoComplete="off"
              className="min-h-[84px]"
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

        <div className="space-y-3 border-t border-border pt-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Where does this resource belong?</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Set the academic details of the material itself. They start from your profile, but
              you can change them for this upload. You can upload material for any semester,
              including junior semesters; this will not change your profile's current semester.
            </p>
          </div>

          <AcademicPathSelects
            value={academic}
            onChange={(next) => {
              setAcademic(next);
              setSubjectName("");
              setUnitName("");
            }}
            semesterLabel="Semester this resource belongs to"
            disabled={uploading}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="upload-subject-name">Subject name</Label>
              <SearchableInput
                id="upload-subject-name"
                value={subjectName}
                options={subjects.map((option) => option.label)}
                onValueChange={(nextValue) => {
                  setSubjectName(nextValue);
                  setUnitName("");
                }}
                placeholder="Type the subject name"
                maxLength={160}
                required
                disabled={uploading}
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">
                Type any subject name directly. Suggestions appear when catalogue subjects exist,
                but choosing a suggestion is optional.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="upload-unit-name">Unit / chapter (optional)</Label>
              <SearchableInput
                id="upload-unit-name"
                value={unitName}
                options={units.map((option) => option.label)}
                onValueChange={setUnitName}
                placeholder="Type a unit or chapter name"
                maxLength={160}
                disabled={uploading}
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">
                Optional. You can type a custom unit or chapter, even when it is not listed.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-border pt-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Save as draft or publish now?</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Publishing makes the resource visible to every student in the library and in Browse. A
              draft stays private to you until you publish it from your dashboard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              name="visibility"
              value="draft"
              variant="outline"
              disabled={uploading}
            >
              {uploading && pendingVisibility === "draft" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FileUp className="size-4" />
              )}
              Save as draft
            </Button>
            <Button
              type="submit"
              name="visibility"
              value="publish"
              variant="destructive"
              disabled={uploading}
            >
              {uploading && pendingVisibility === "publish" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              Publish immediately
            </Button>
            <Button asChild variant="ghost">
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          </div>
        </div>
      </form>

      <aside className="space-y-6">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground">What happens next</h2>
          <ol className="mt-3 space-y-3 text-sm text-muted-foreground">
            <li>
              <span className="font-medium text-foreground">1. Choose visibility.</span> Save as
              draft to keep it private, or publish immediately to share it with everyone.
            </li>
            <li>
              <span className="font-medium text-foreground">2. Upload.</span> The file goes to
              private storage under your account; only short-lived signed links can reach it.
            </li>
            <li>
              <span className="font-medium text-foreground">3. Manage it later.</span> Publish or
              unpublish at any time from your dashboard.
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
