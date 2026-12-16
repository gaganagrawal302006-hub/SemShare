import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Download,
  Eye,
  FileQuestion,
  FileText,
  Layers,
  Loader2,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";

import { RequireAuth } from "@/components/require-auth";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { ResourceVoteButton } from "@/components/resource-vote-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { formatFileSize, type Resource } from "@/lib/resource-data";
import {
  useDeleteResource,
  useResourceDetail,
  useUpdateResourceStatus,
} from "@/lib/resource-queries";
import { createResourceFileUrl } from "@/lib/resources-service";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";

export const Route = createFileRoute("/_app/resource/$id")({
  head: () => ({
    meta: [
      { title: "Resource — SemShare" },
      {
        name: "description",
        content:
          "Open a SemShare resource to review its academic context and securely preview or download the shared file.",
      },
    ],
  }),
  component: ResourceDetailRoute,
});

// Resource details are part of the gated library, so a signed-out visitor is
// sent to /login and returned here once authenticated.
function ResourceDetailRoute() {
  return (
    <RequireAuth>
      <ResourceDetailPage />
    </RequireAuth>
  );
}

function ResourceDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const { resource, isPending, isError, error, refetch } = useResourceDetail(id, user?.id ?? null);

  if (isError) {
    return (
      <section className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>
            {error?.message ?? "This resource could not be loaded."}{" "}
            <button
              type="button"
              onClick={refetch}
              className="cursor-pointer font-medium underline underline-offset-4"
            >
              Try again
            </button>
          </AlertDescription>
        </Alert>
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link to="/browse" search={DEFAULT_BROWSE_SEARCH}>
              <ArrowLeft className="size-4" />
              Back to browse
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  if (!resource) {
    return isPending ? <ResourceDetailLoading /> : <ResourceNotFound />;
  }

  return <ResourceDetail resource={resource} />;
}

function ResourceDetailLoading() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <Skeleton className="h-5 w-32" />
        <div className="mt-6 space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-full max-w-2xl" />
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    </section>
  );
}

function ResourceNotFound() {
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <FileQuestion className="size-6" aria-hidden="true" />
      </span>
      <h1 className="font-display mt-4 text-2xl text-foreground">Resource not available</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        This resource could have been removed or unpublished, or the link may be incorrect. Only
        published resources are visible to other students.
      </p>
      <Button asChild className="mt-6">
        <Link to="/browse" search={DEFAULT_BROWSE_SEARCH}>
          <ArrowLeft className="size-4" />
          Back to browse
        </Link>
      </Button>
    </section>
  );
}

function ResourceDetail({ resource }: { resource: Resource }) {
  const navigate = useNavigate();
  const [fileUrl, setFileUrl] = useState("");
  const [busyAction, setBusyAction] = useState<"" | "preview" | "download">("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const statusMutation = useUpdateResourceStatus();
  const deleteMutation = useDeleteResource();

  const academicRows = [
    { label: "University", value: resource.university },
    { label: "College", value: resource.college },
    { label: "Course", value: resource.course },
    { label: "Branch", value: resource.branch },
    { label: "Scheme", value: resource.scheme },
    { label: "Batch", value: resource.batch },
    { label: "Semester", value: resource.semester },
    { label: "Subject", value: resource.subject },
    { label: "Unit", value: resource.unit },
  ].filter((row) => row.value.trim().length > 0);

  const sizeLabel = formatFileSize(resource.sizeBytes);

  const openSignedFile = async (action: "preview" | "download") => {
    setBusyAction(action);
    setActionError("");
    try {
      // Signed URLs are short-lived; a fresh one is minted for every action.
      const url = await createResourceFileUrl(resource.storagePath, 60);
      if (action === "preview") {
        setFileUrl(url);
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (openError) {
      setActionError(
        openError instanceof Error ? openError.message : "The file could not be opened.",
      );
    } finally {
      setBusyAction("");
    }
  };

  const changeStatus = async (status: Resource["status"]) => {
    setActionError("");
    setNotice("");
    try {
      await statusMutation.mutateAsync({ id: resource.id, status });
      setNotice(status === "Published" ? "Resource published." : "Resource unpublished.");
    } catch (statusError) {
      setActionError(
        statusError instanceof Error ? statusError.message : "The status could not be changed.",
      );
    }
  };

  const removeResource = async () => {
    setActionError("");
    setNotice("");
    try {
      const result = await deleteMutation.mutateAsync({
        id: resource.id,
        storagePath: resource.storagePath,
      });
      // The row is gone either way; a failed file cleanup is reported instead of
      // being hidden, because the object then needs removing later.
      setNotice(
        result.storageCleanupFailed
          ? "The record was deleted. Its file could not be removed from storage and may need cleaning up later."
          : "Resource deleted.",
      );
      await navigate({ to: "/dashboard" });
    } catch (deleteError) {
      setConfirmingDelete(false);
      setActionError(
        deleteError instanceof Error ? deleteError.message : "The resource could not be deleted.",
      );
    }
  };

  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <Link
          to="/browse"
          search={DEFAULT_BROWSE_SEARCH}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to browse
        </Link>

        <header className="mt-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <ResourceTypeIcon type={resource.type} className="size-5" />
            </span>
            <Badge variant="outline" className="font-medium text-muted-foreground">
              {resource.type}
            </Badge>
            <Badge
              variant="outline"
              className={
                resource.status === "Published"
                  ? "border-transparent bg-primary/10 text-primary"
                  : "border-transparent bg-muted text-muted-foreground"
              }
            >
              {resource.status}
            </Badge>
          </div>

          <div>
            <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">
              {resource.title}
            </h1>
            {resource.description ? (
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground">
                {resource.description}
              </p>
            ) : null}
          </div>

          {resource.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {resource.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}
        </header>

        {actionError ? (
          <Alert variant="destructive" className="mt-6">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        ) : null}
        {notice ? (
          <Alert className="mt-6">
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        ) : null}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Study material</h2>
              </div>

              {resource.hasFile ? (
                <>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">File</dt>
                      <dd className="min-w-0 truncate font-medium text-foreground">
                        {resource.fileName}
                      </dd>
                    </div>
                    {sizeLabel ? (
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-muted-foreground">Size</dt>
                        <dd className="font-medium text-foreground">{sizeLabel}</dd>
                      </div>
                    ) : null}
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      onClick={() => void openSignedFile("preview")}
                      disabled={busyAction !== ""}
                    >
                      {busyAction === "preview" ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                      Preview file
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => void openSignedFile("download")}
                      disabled={busyAction !== ""}
                    >
                      {busyAction === "download" ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Download className="size-4" />
                      )}
                      Download
                    </Button>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    Files live in private storage. Preview and download links are signed and expire
                    after one minute.
                  </p>

                  {fileUrl ? (
                    <div className="mt-4 overflow-hidden rounded-lg border border-border">
                      <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-3 py-2">
                        <span className="text-sm font-medium text-foreground">File preview</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setFileUrl("")}
                          aria-label="Close file preview"
                          className="h-8 gap-1.5"
                        >
                          <X className="size-4" aria-hidden="true" />
                          Close preview
                        </Button>
                      </div>
                      <iframe
                        src={fileUrl}
                        title={`Preview of ${resource.title}`}
                        className="h-[480px] w-full bg-muted"
                      />
                      <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2">
                        <span className="text-xs text-muted-foreground">
                          Preview link valid for one minute.
                        </span>
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                        >
                          Open in a new tab
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                    This resource is a link rather than an uploaded file.
                  </p>
                  {resource.externalUrl ? (
                    <Button asChild variant="outline" className="mt-4">
                      <a href={resource.externalUrl} target="_blank" rel="noopener noreferrer">
                        Open resource
                        <ArrowUpRight className="size-4" />
                      </a>
                    </Button>
                  ) : null}
                </>
              )}
            </div>

            <ResourceVoteButton resourceId={resource.id} ownerId={resource.ownerId} />

            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Academic context</h2>
              </div>
              {academicRows.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No academic context was recorded for this resource.
                </p>
              ) : (
                <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  {academicRows.map((row) => (
                    <div key={row.label}>
                      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        {row.label}
                      </dt>
                      <dd className="text-sm font-medium text-foreground">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Resource details</h2>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="font-medium text-foreground">{resource.type}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Uploaded
                  </dt>
                  <dd className="font-medium text-foreground">{resource.uploadDate || "—"}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    Last updated
                  </dt>
                  <dd className="font-medium text-foreground">{resource.updatedDate || "—"}</dd>
                </div>
              </dl>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <UserRound className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Contributor</h2>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold uppercase text-secondary-foreground">
                  {resource.owner.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{resource.owner}</p>
                  <p className="text-xs text-muted-foreground">
                    {resource.isMine ? "Your upload" : "Student contributor"}
                  </p>
                </div>
              </div>
            </div>

            {resource.isMine ? (
              <div className="rounded-xl border bg-card p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-foreground">Manage your upload</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Only you can publish, unpublish or delete this resource.
                </p>

                <div className="mt-4 flex flex-col gap-2">
                  {resource.status === "Published" ? (
                    <Button
                      variant="outline"
                      disabled={statusMutation.isPending}
                      onClick={() => void changeStatus("Unpublished")}
                    >
                      Unpublish
                    </Button>
                  ) : (
                    <Button
                      disabled={statusMutation.isPending}
                      onClick={() => void changeStatus("Published")}
                    >
                      <Upload className="size-4" />
                      Publish to the library
                    </Button>
                  )}

                  {confirmingDelete ? (
                    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3">
                      <p className="text-xs leading-relaxed text-foreground">
                        Delete this resource and its file? This cannot be undone.
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={deleteMutation.isPending}
                          onClick={() => void removeResource()}
                        >
                          {deleteMutation.isPending ? "Deleting…" : "Delete"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmingDelete(false)}
                          disabled={deleteMutation.isPending}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button variant="ghost" onClick={() => setConfirmingDelete(true)}>
                      <Trash2 className="size-4" />
                      Delete resource
                    </Button>
                  )}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </section>
  );
}
