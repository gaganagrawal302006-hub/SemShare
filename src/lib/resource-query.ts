import {
  RESOURCE_TYPES,
  isResourceDiscoverable,
  type Resource,
  type ResourceType,
} from "./resource-data";

export type SortKey = "latest" | "oldest" | "title" | "popular";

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

export const SORT_KEYS: SortKey[] = ["latest", "oldest", "title", "popular"];

export const DEFAULT_BROWSE_SEARCH: BrowseSearch = {
  q: "",
  type: "All",
  sort: "latest",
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
  return value === "latest" || value === "oldest" || value === "title" || value === "popular"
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
    if (sort === "popular") {
      return (
        b.helpfulVotes - a.helpfulVotes ||
        toTime(b.updatedAt) - toTime(a.updatedAt) ||
        a.title.localeCompare(b.title)
      );
    }
    if (sort === "title") {
      return a.title.localeCompare(b.title);
    }
    if (sort === "oldest") {
      return toTime(a.updatedAt) - toTime(b.updatedAt);
    }
    return toTime(b.updatedAt) - toTime(a.updatedAt);
  });
}

/** Distinct values for one academic level, used to build the filter dropdowns. */
export function distinctValues(resources: Resource[], field: AcademicFilterField): string[] {
  const unique = new Map<string, string>();
  for (const resource of resources) {
    const value = resource[field].trim();
    const key = value.toLocaleLowerCase().replace(/\s+/g, " ");
    if (value && !unique.has(key)) {
      unique.set(key, value);
    }
  }
  return [...unique.values()].sort((a, b) => a.localeCompare(b));
}

function normalizeAcademicValue(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

/** Applies the search text, resource-type filter and academic filters. */
export function filterResources(resources: Resource[], search: BrowseSearch): Resource[] {
  return resources.filter((resource) => {
    if (search.type !== "All" && resource.type !== search.type) {
      return false;
    }

    for (const field of ACADEMIC_FILTER_FIELDS) {
      const selected = search[field];
      if (selected && normalizeAcademicValue(resource[field]) !== normalizeAcademicValue(selected)) {
        return false;
      }
    }

    return matchesSearch(resource, search.q);
  });
}
