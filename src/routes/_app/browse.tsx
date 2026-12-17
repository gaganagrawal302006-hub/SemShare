import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Frown, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo } from "react";

import { RequireAuth } from "@/components/require-auth";
import { ResourceCard } from "@/components/resource-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SearchableInput } from "@/components/searchable-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { RESOURCE_TYPES } from "@/lib/resource-data";
import {
  ACADEMIC_FILTER_FIELDS,
  DEFAULT_BROWSE_SEARCH,
  type AcademicFilterField,
  type BrowseSearch,
  type ResourceFilter,
  type SortKey,
  distinctValues,
  filterResources,
  parseBrowseSearch,
  sortResources,
} from "@/lib/resource-query";
import { usePublishedResources } from "@/lib/resource-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/browse")({
  validateSearch: (search: Record<string, unknown>) => parseBrowseSearch(search),
  head: () => ({
    meta: [
      { title: "Browse resources — SemShare" },
      {
        name: "description",
        content:
          "Search and filter student-shared notes, previous-year papers, assignments and practical material by college, branch, semester and subject.",
      },
      { property: "og:title", content: "Browse resources — SemShare" },
      {
        property: "og:description",
        content:
          "Filter the SemShare library by resource type and academic context, then open any resource for full details.",
      },
    ],
  }),
  component: BrowseRoute,
});

// The library is only reachable with a session; RequireAuth sends signed-out
// visitors to /login and back here afterwards.
function BrowseRoute() {
  return (
    <RequireAuth>
      <BrowsePage />
    </RequireAuth>
  );
}

const ACADEMIC_FIELD_LABELS: Record<AcademicFilterField, string> = {
  university: "University",
  college: "College",
  branch: "Branch",
  semester: "Semester",
  subject: "Subject",
  unit: "Unit",
};

const SORT_LABELS: Record<SortKey, string> = {
  latest: "Recently updated",
  oldest: "Oldest first",
  title: "Title (A–Z)",
  popular: "Most popular",
};

function BrowsePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();

  // Only published resources are discoverable in the library. When the request
  // fails the list stays empty and the error is shown instead of substitute data.
  const {
    resources: publishedResources,
    isPending,
    isError,
    error,
    refetch,
  } = usePublishedResources(user?.id ?? null);

  const updateSearch = (patch: Partial<BrowseSearch>) => {
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true });
  };

  const updateAcademicField = (field: AcademicFilterField, value: string) => {
    // Keep every other selection intact so students can combine filters in
    // any order (for example, college first and university afterwards).
    updateSearch({ [field]: value });
  };

  const resetAll = () => updateSearch(DEFAULT_BROWSE_SEARCH);

  const academicOptions = useMemo(() => {
    const options = {} as Record<AcademicFilterField, string[]>;

    // Build each dropdown from resources matching all the OTHER active filters.
    // This keeps the choices useful without forcing a fixed selection order.
    for (const field of ACADEMIC_FILTER_FIELDS) {
      const pool = filterResources(publishedResources, { ...search, [field]: "" });
      options[field] = distinctValues(pool, field);
    }

    return options;
  }, [publishedResources, search]);

  const searchSuggestionResources = useMemo(
    () => filterResources(publishedResources, { ...search, q: "" }),
    [publishedResources, search],
  );

  const searchSuggestions = useMemo(() => {
    const values = new Map<string, string>();
    for (const resource of searchSuggestionResources) {
      for (const value of [resource.title, resource.subject, resource.unit, ...resource.tags]) {
        const trimmed = value?.trim();
        if (trimmed) {
          const key = trimmed.toLocaleLowerCase().replace(/\s+/g, " ");
          if (!values.has(key)) values.set(key, trimmed);
        }
      }
    }
    return [...values.values()].sort((a, b) => a.localeCompare(b)).slice(0, 100);
  }, [searchSuggestionResources]);

  const results = useMemo(
    () => sortResources(filterResources(publishedResources, search), search.sort),
    [publishedResources, search],
  );

  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> = [];
  if (search.q) {
    activeFilters.push({
      key: "q",
      label: `“${search.q}”`,
      onClear: () => updateSearch({ q: "" }),
    });
  }
  if (search.type !== "All") {
    activeFilters.push({
      key: "type",
      label: search.type,
      onClear: () => updateSearch({ type: "All" }),
    });
  }
  for (const field of ACADEMIC_FILTER_FIELDS) {
    const selected = search[field];
    if (selected) {
      activeFilters.push({
        key: field,
        label: `${ACADEMIC_FIELD_LABELS[field]}: ${selected}`,
        onClear: () => updateAcademicField(field, ""),
      });
    }
  }

  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Browse</p>
        <h1 className="font-display mt-1 text-3xl text-foreground sm:text-4xl">
          Browse the resource library
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Search by title, description, subject, unit or tags, then narrow the list by resource type
          and academic context. Only published resources appear here.
        </p>

        {isError ? (
          <Alert variant="destructive" className="mt-4">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertTitle>The library could not be loaded</AlertTitle>
            <AlertDescription>
              {error?.message ?? "The resource library is unavailable right now."}{" "}
              <button
                type="button"
                onClick={refetch}
                className="cursor-pointer font-medium underline underline-offset-4"
              >
                Try again
              </button>
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="mt-6">
          <label htmlFor="browse-search" className="sr-only">
            Search resources by title, description, subject, unit or tag
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <SearchableInput
              id="browse-search"
              value={search.q}
              options={searchSuggestions}
              onValueChange={(value) => updateSearch({ q: value })}
              placeholder="Search titles, descriptions, subjects, units or tags"
              className="h-11 pl-9"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="mt-6 rounded-xl border bg-card p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Filters</h2>
            <span className="text-xs text-muted-foreground">
              Combine category, university, college and academic filters
            </span>
            {activeFilters.length > 0 ? (
              <Button variant="ghost" size="sm" className="ml-auto h-8 text-xs" onClick={resetAll}>
                <RotateCcw className="size-3.5" />
                Reset all
              </Button>
            ) : null}
          </div>

          <div
            className="mt-4 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by resource type"
          >
            {(["All", ...RESOURCE_TYPES] as ResourceFilter[]).map((type) => {
              const isActive = search.type === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => updateSearch({ type })}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  {type}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ACADEMIC_FILTER_FIELDS.map((field) => {
              const options = academicOptions[field];
              const selected = search[field];
              // Keep a filter visible even when the library currently has only
              // one available value for it; it can still be useful to students.
              if (options.length === 0 && !selected) {
                return null;
              }

              const label = ACADEMIC_FIELD_LABELS[field];
              return (
                <div key={field} className="space-y-1.5">
                  <label
                    htmlFor={`filter-${field}`}
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    {label}
                  </label>
                  <SearchableInput
                    id={`filter-${field}`}
                    value={selected}
                    options={options}
                    onValueChange={(value) => updateAcademicField(field, value)}
                    placeholder={`Any ${label.toLowerCase()} — type to search`}
                    className="h-9"
                    autoComplete="off"
                  />
                  {selected ? (
                    <button
                      type="button"
                      onClick={() => updateAcademicField(field, "")}
                      className="cursor-pointer text-xs font-medium text-primary underline-offset-4 hover:underline"
                      aria-label={`Clear ${label.toLowerCase()} filter`}
                    >
                      Clear {label.toLowerCase()}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>

          {activeFilters.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <span className="text-xs font-medium text-muted-foreground">Active:</span>
              {activeFilters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={filter.onClear}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  aria-label={`Remove filter ${filter.label}`}
                >
                  {filter.label}
                  <X className="size-3" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {isPending
              ? "Loading resources…"
              : `${results.length} of ${publishedResources.length} published resources`}
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="browse-sort" className="text-xs text-muted-foreground">
              Sort by
            </label>
            <Select
              value={search.sort}
              onValueChange={(value) => updateSearch({ sort: value as SortKey })}
            >
              <SelectTrigger id="browse-sort" className="h-9 w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {SORT_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isPending ? (
          <div
            className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            role="status"
            aria-label="Loading resources"
          >
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-56 w-full rounded-xl" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <Frown className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
            <h2 className="font-display mt-3 text-lg text-foreground">
              {publishedResources.length === 0
                ? "No resources available yet"
                : "No resources available for this selection"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {publishedResources.length === 0
                ? "There are no published resources here yet. Be the first to share useful notes, papers or practical material."
                : "No resources are available for these filters yet. Try another college, semester or keyword, or reset the filters."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {publishedResources.length === 0 ? (
                <Button asChild>
                  <Link to="/upload">Upload a resource</Link>
                </Button>
              ) : (
                <Button variant="outline" onClick={resetAll}>
                  <RotateCcw className="size-4" />
                  Reset all filters
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
