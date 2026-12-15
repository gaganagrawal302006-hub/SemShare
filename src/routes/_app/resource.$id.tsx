import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock,
  FileQuestion,
  FileText,
  Info,
  Layers,
  Star,
  ThumbsUp,
  UserRound,
} from "lucide-react";

import { DemoDataNotice } from "@/components/demo-data-notice";
import { RequireAuth } from "@/components/require-auth";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DEMO_RESOURCES, type Resource } from "@/lib/resource-data";
import { DEFAULT_BROWSE_SEARCH, getPublishedResourceById } from "@/lib/resource-query";
import { usePublishedResource } from "@/lib/resource-queries";
import type { ResourceSource } from "@/lib/resources-service";

export const Route = createFileRoute("/_app/resource/$id")({
  head: ({ params }) => {
    const resource = getPublishedResourceById(DEMO_RESOURCES, params.id);
    const title = resource ? `${resource.title} — SemShare` : "Resource not available — SemShare";
    const description = resource
      ? resource.description
      : "This resource is not publicly available in the SemShare demo library.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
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
  const { resource, source, isPending } = usePublishedResource(id);

  if (!resource) {
    // The bundled demo ids render immediately; a database id shows a loading
    // state while the row is fetched rather than a premature "not found".
    return isPending ? <ResourceDetailLoading /> : <ResourceNotFound />;
  }

  return <ResourceDetail resource={resource} source={source} />;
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
        This resource could have been removed, unpublished, or the link may be incorrect. Only
        published resources are publicly visible on SemShare.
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

function ResourceDetail({
  resource,
  source,
}: {
  resource: Resource;
  source: ResourceSource | undefined;
}) {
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

  const hasRating = resource.rating > 0;
  const hasHelpfulVotes = resource.helpfulVotes > 0;
  const hasSource = Boolean(resource.externalUrl) || resource.fileName.trim().length > 0;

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
            <Badge className="bg-primary/10 text-primary" variant="outline">
              {resource.status}
            </Badge>
          </div>

          <div>
            <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">
              {resource.title}
            </h1>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground">
              {resource.description}
            </p>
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

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Academic context</h2>
              </div>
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
                  <dt className="text-muted-foreground">Version</dt>
                  <dd className="font-medium text-foreground">v{resource.version}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Uploaded
                  </dt>
                  <dd className="font-medium text-foreground">{resource.uploadDate}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    Last updated
                  </dt>
                  <dd className="font-medium text-foreground">{resource.updatedDate}</dd>
                </div>
                {hasSource ? (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">
                      {resource.externalUrl ? "Source" : "File"}
                    </dt>
                    <dd className="min-w-0 truncate font-medium text-foreground">
                      {resource.externalUrl
                        ? "External link"
                        : `${resource.fileName} · ${resource.fileSize} MB`}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {resource.externalUrl ? (
                <Button asChild variant="outline" className="mt-4">
                  <a href={resource.externalUrl} target="_blank" rel="noopener noreferrer">
                    Open external resource
                    <ArrowUpRight className="size-4" />
                  </a>
                </Button>
              ) : (
                <p className="mt-4 flex items-start gap-2 rounded-lg border border-dashed border-border bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  File preview and download are not part of this prototype, so only the file details
                  are shown here.
                </p>
              )}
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
                    {resource.isMine ? "Your contribution" : "Student contributor"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <ThumbsUp className="size-4 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Helpfulness</h2>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Rating</dt>
                  <dd className="flex items-center gap-1 font-medium text-foreground">
                    {hasRating ? (
                      <>
                        <Star
                          className="size-3.5 fill-current text-accent-foreground"
                          aria-hidden="true"
                        />
                        {resource.rating.toFixed(1)}
                      </>
                    ) : (
                      <span className="text-muted-foreground">No ratings yet</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Reviews</dt>
                  <dd className="font-medium text-foreground">
                    {resource.reviewCount > 0 ? resource.reviewCount : "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Helpful votes</dt>
                  <dd className="font-medium text-foreground">
                    {hasHelpfulVotes ? resource.helpfulVotes : "—"}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Voting and reviews are not interactive in this prototype — the numbers come from the
                sample data set.
              </p>
            </div>

            <DemoDataNotice source={source} />
          </aside>
        </div>
      </div>
    </section>
  );
}
