import { Link } from "@tanstack/react-router";
import { ArrowRight, Star, ThumbsUp } from "lucide-react";

import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Badge } from "@/components/ui/badge";
import type { Resource } from "@/lib/resource-data";

function formatSource(resource: Resource) {
  if (resource.externalUrl) {
    return "External link";
  }

  return `${resource.fileName} · ${resource.fileSize} MB`;
}

export function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <Link
      to="/resource/$id"
      params={{ id: resource.id }}
      aria-label={`View details for ${resource.title}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <article className="flex h-full flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm transition-shadow group-hover:border-primary/40 group-hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <ResourceTypeIcon type={resource.type} />
            </span>
            <Badge variant="outline" className="min-w-0 truncate font-medium text-muted-foreground">
              {resource.type}
            </Badge>
          </div>

          {resource.rating > 0 ? (
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground">
              <Star className="size-3.5 fill-current text-accent-foreground" aria-hidden="true" />
              {resource.rating.toFixed(1)}
            </span>
          ) : (
            <span className="shrink-0 text-xs text-muted-foreground">Not rated yet</span>
          )}
        </div>

        <div className="space-y-1.5">
          <h3 className="font-display text-base leading-snug text-foreground">{resource.title}</h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {resource.description}
          </p>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <p className="truncate">
            {resource.subject} · {resource.semester}
          </p>
          <p className="truncate">
            {resource.unit} · {resource.branch}
          </p>
        </div>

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

        <div className="mt-auto space-y-2 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold uppercase text-secondary-foreground">
                {resource.owner.slice(0, 1)}
              </span>
              <span className="truncate">{resource.owner}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <ThumbsUp className="size-3.5" aria-hidden="true" />
              {resource.helpfulVotes} helpful
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">
              {formatSource(resource)} · updated {resource.updatedDate}
            </span>
            <span className="flex shrink-0 items-center gap-1 font-medium text-primary">
              View details
              <ArrowRight
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
