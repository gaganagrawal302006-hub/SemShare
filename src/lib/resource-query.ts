import {
  RESOURCE_TYPES,
  isResourceDiscoverable,
  type Resource,
  type ResourceType,
} from "./resource-data";

export type SortKey = "helpful" | "latest" | "rating";

export type ResourceFilter = "All" | ResourceType;

/** Ordered academic levels, from broadest to most specific, used by the filters. */
export const ACADEMIC_FILTER_FIELDS = [
  "university",
  "college",
  "branch",
  "semester",
  "subject",
  "unit",
] as const;

export type AcademicFilterField = (typeof ACADEMIC_FILTER_FIELDS)[number];

/** Search state for the browse page. Every field has a safe empty/"All" default. */
export interface BrowseSearch {
  q: string;
  type: ResourceFilter;
  sort: SortKey;
  university: string;
  college: string;
  branch: string;
  semester: string;
  subject: string;
  unit: string;
}

export const SORT_KEYS: SortKey[] = ["helpful", "latest", "rating"];

export const DEFAULT_BROWSE_SEARCH: BrowseSearch = {
  q: "",
  type: "All",
  sort: "helpful",
  university: "",
  college: "",
  branch: "",
  semester: "",
  subject: "",
  unit: "",
};

function toTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toSortKey(value: unknown): SortKey {
  return value === "latest" || value === "rating" || value === "helpful"
    ? value
    : DEFAULT_BROWSE_SEARCH.sort;
}

function toTypeFilter(value: unknown): ResourceFilter {
  return typeof value === "string" && (RESOURCE_TYPES as readonly string[]).includes(value)
    ? (value as ResourceType)
    : "All";
}

/** Normalises whatever is in the URL into a valid, fully-populated search object. */
export function parseBrowseSearch(input: Record<string, unknown>): BrowseSearch {
  return {
    q: toTrimmedString(input["q"]).slice(0, 120),
    type: toTypeFilter(input["type"]),
    sort: toSortKey(input["sort"]),
    university: toTrimmedString(input["university"]),
    college: toTrimmedString(input["college"]),
    branch: toTrimmedString(input["branch"]),
    semester: toTrimmedString(input["semester"]),
    subject: toTrimmedString(input["subject"]),
    unit: toTrimmedString(input["unit"]),
  };
}

export function getPublishedResources(resources: Resource[]): Resource[] {
  return resources.filter(isResourceDiscoverable);
}

/**
 * Looks up a resource that is allowed to appear in public discovery. Draft,
 * unpublished and pending-review resources are treated as not found so they
 * never leak through direct detail URLs.
 */
export function getPublishedResourceById(resources: Resource[], id: string): Resource | undefined {
  return resources.find((resource) => resource.id === id && isResourceDiscoverable(resource));
}

export function matchesSearch(resource: Resource, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  const haystack = [
    resource.title,
    resource.description,
    resource.subject,
    resource.unit,
    resource.tags.join(" "),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(needle);
}

export function sortResources(resources: Resource[], sort: SortKey): Resource[] {
  const toTime = (value: string): number => {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
  };

  return [...resources].sort((a, b) => {
    if (sort === "latest") {
      return toTime(b.updatedDate) - toTime(a.updatedDate);
    }
    if (sort === "rating") {
      return b.rating - a.rating || b.helpfulVotes - a.helpfulVotes;
    }
    return b.helpfulVotes - a.helpfulVotes || b.rating - a.rating;
  });
}

/** Distinct values for one academic level, used to build the filter dropdowns. */
export function distinctValues(resources: Resource[], field: AcademicFilterField): string[] {
  const seen = new Set<string>();
  for (const resource of resources) {
    const value = resource[field];
    if (value) {
      seen.add(value);
    }
  }
  return [...seen].sort((a, b) => a.localeCompare(b));
}

/** Applies the search text, resource-type filter and academic filters. */
export function filterResources(resources: Resource[], search: BrowseSearch): Resource[] {
  return resources.filter((resource) => {
    if (search.type !== "All" && resource.type !== search.type) {
      return false;
    }

    for (const field of ACADEMIC_FILTER_FIELDS) {
      const selected = search[field];
      if (selected && resource[field] !== selected) {
        return false;
      }
    }

    return matchesSearch(resource, search.q);
  });
}
