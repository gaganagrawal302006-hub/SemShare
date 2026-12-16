import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Link2 } from "lucide-react";

import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Badge } from "@/components/ui/badge";
import { formatFileSize, type Resource } from "@/lib/resource-data";

function formatSource(resource: Resource) {
  if (!resource.hasFile) {
    return "External link";
  }
  const size = formatFileSize(resource.sizeBytes);
  return size ? `${resource.fileName} · ${size}` : resource.fileName;
}

const STATUS_CLASS: Record<Resource["status"], string> = {
  Published: "border-transparent bg-primary/10 text-primary",
  Draft: "border-transparent bg-muted text-muted-foreground",
  Unpublished: "border-transparent bg-muted text-muted-foreground",
  "Pending Review": "border-transparent bg-accent text-accent-foreground",
};

export function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <Link
      to="/resource/$id"
      params={{ id: resource.id }}
      aria-label={`View details for ${resource.title}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <article className="resource-card flex h-full flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm transition-shadow group-hover:border-primary/40 group-hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <ResourceTypeIcon type={resource.type} />
            </span>
            <Badge variant="outline" className="min-w-0 truncate font-medium text-muted-foreground">
              {resource.type}
            </Badge>
          </div>

          {resource.status === "Published" ? null : (
            <Badge
              variant="outline"
              className={`shrink-0 font-medium ${STATUS_CLASS[resource.status]}`}
            >
              {resource.status}
            </Badge>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-base font-semibold text-foreground">{resource.title}</h3>
          {resource.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {resource.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {resource.subject ? (
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {resource.subject}
            </span>
          ) : null}
          {resource.semester ? (
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {resource.semester}
            </span>
          ) : null}
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-border pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold uppercase text-secondary-foreground">
              {resource.owner.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {resource.isMine ? "Your upload" : resource.owner}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">{resource.uploadDate}</p>
            </div>
          </div>

          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            {resource.hasFile ? (
              <FileText className="size-3.5" aria-hidden="true" />
            ) : (
              <Link2 className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden max-w-[10rem] truncate sm:inline">
              {formatSource(resource)}
            </span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </article>
    </Link>
  );
}
