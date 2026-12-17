import { describe, expect, it } from "vitest";

import type { Resource } from "@/lib/resource-data";
import {
  DEFAULT_BROWSE_SEARCH,
  distinctValues,
  type BrowseSearch,
  filterResources,
  getPublishedResourceById,
  getPublishedResources,
  parseBrowseSearch,
  sortResources,
} from "@/lib/resource-query";

/**
 * Local fixtures. The app no longer bundles demo resources, so the query logic
 * is tested against records shaped exactly like the ones the Supabase service
 * returns.
 */
function makeResource(overrides: Partial<Resource> & Pick<Resource, "id">): Resource {
  return {
    title: `Resource ${overrides.id}`,
    description: "",
    type: "Notes",
    tags: [],
    status: "Published",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    uploadDate: "Jan 01, 2024",
    updatedDate: "Jan 01, 2024",
    owner: "Test student",
    ownerAvatarUrl: null,
    isMine: false,
    version: 1,
    helpfulVotes: 0,
    storagePath: "",
    fileName: "",
    mimeType: "",
    sizeBytes: 0,
    hasFile: false,
    externalUrl: "",
    university: "",
    college: "",
    course: "",
    branch: "",
    scheme: "",
    batch: "",
    semester: "",
    subject: "",
    unit: "",
    ...overrides,
  };
}

const RESOURCES: Resource[] = [
  makeResource({
    id: "resource-1",
    type: "Notes",
    university: "Meridian University",
    subject: "Data Structures",
    updatedAt: "2024-06-01T00:00:00.000Z",
  }),
  makeResource({ id: "resource-2", type: "PYQ", updatedAt: "2024-05-01T00:00:00.000Z" }),
  makeResource({ id: "resource-3", status: "Pending Review" }),
  makeResource({ id: "resource-4", status: "Draft" }),
  makeResource({ id: "resource-5", status: "Unpublished" }),
  makeResource({ id: "resource-6", type: "Assignment", updatedAt: "2024-04-01T00:00:00.000Z" }),
  makeResource({
    id: "resource-7",
    type: "Notes",
    university: "Meridian University",
    subject: "Data Structures",
    updatedAt: "2024-03-01T00:00:00.000Z",
  }),
  makeResource({
    id: "resource-8",
    type: "Practical Material",
    subject: "Database Systems",
    unit: "SQL joins and normalisation",
    updatedAt: "2024-02-01T00:00:00.000Z",
  }),
];

const PUBLISHED = getPublishedResources(RESOURCES);

describe("resource query", () => {
  it("only exposes published resources in discovery", () => {
    expect(PUBLISHED.map((resource) => resource.id).sort()).toEqual([
      "resource-1",
      "resource-2",
      "resource-6",
      "resource-7",
      "resource-8",
    ]);
  });

  it("hides draft, unpublished and pending-review resources from detail lookups", () => {
    expect(getPublishedResourceById(RESOURCES, "resource-1")?.id).toBe("resource-1");
    expect(getPublishedResourceById(RESOURCES, "resource-3")).toBeUndefined(); // Pending Review
    expect(getPublishedResourceById(RESOURCES, "resource-4")).toBeUndefined(); // Draft
    expect(getPublishedResourceById(RESOURCES, "resource-5")).toBeUndefined(); // Unpublished
    expect(getPublishedResourceById(RESOURCES, "does-not-exist")).toBeUndefined();
  });

  it("normalises unknown search params back to safe defaults", () => {
    const parsed = parseBrowseSearch({ q: "  trees  ", type: "Bogus", sort: "nope" });

    expect(parsed.q).toBe("trees");
    expect(parsed.type).toBe("All");
    expect(parsed.sort).toBe("latest");
  });

  it("matches search text across title, description, subject, unit and tags", () => {
    const search: BrowseSearch = { ...DEFAULT_BROWSE_SEARCH, q: "sql" };
    const ids = filterResources(PUBLISHED, search).map((resource) => resource.id);

    expect(ids).toContain("resource-8");
    expect(ids).not.toContain("resource-1");
  });

  it("combines the resource-type filter with academic filters", () => {
    const notes: BrowseSearch = { ...DEFAULT_BROWSE_SEARCH, type: "Notes" };
    expect(
      filterResources(PUBLISHED, notes)
        .map((resource) => resource.id)
        .sort(),
    ).toEqual(["resource-1", "resource-7"]);

    const meridianNotes: BrowseSearch = {
      ...DEFAULT_BROWSE_SEARCH,
      type: "Notes",
      university: "Meridian University",
      subject: "Data Structures",
    };
    expect(filterResources(PUBLISHED, meridianNotes).map((resource) => resource.id)).toEqual([
      "resource-1",
      "resource-7",
    ]);
  });

  it("sorts by newest update, oldest update, title and helpful-vote popularity", () => {
    expect(sortResources(PUBLISHED, "latest")[0]?.id).toBe("resource-1");
    expect(sortResources(PUBLISHED, "oldest")[0]?.id).toBe("resource-8");
    expect(sortResources(PUBLISHED, "title")[0]?.id).toBe("resource-1");

    const popularityResources = [
      { ...PUBLISHED[0], helpfulVotes: 2 },
      { ...PUBLISHED[1], helpfulVotes: 7 },
      { ...PUBLISHED[2], helpfulVotes: 7, updatedAt: "2024-12-01T00:00:00.000Z" },
    ];
    expect(sortResources(popularityResources, "popular").map((resource) => resource.id)).toEqual([
      "resource-6",
      "resource-2",
      "resource-1",
    ]);
  });

  it("shows each academic filter value once and matches case/spacing variants", () => {
    const subjectResources = [
      makeResource({ id: "subject-1", subject: "Data Structure" }),
      makeResource({ id: "subject-2", subject: " data structure " }),
      makeResource({ id: "subject-3", subject: "DATA STRUCTURE" }),
      makeResource({ id: "subject-4", subject: "Digital System" }),
    ];

    expect(distinctValues(subjectResources, "subject")).toEqual([
      "Data Structure",
      "Digital System",
    ]);
    const filtered = filterResources(subjectResources, {
      ...DEFAULT_BROWSE_SEARCH,
      subject: "Data Structure",
    });
    expect(filtered.map((resource) => resource.id)).toEqual([
      "subject-1",
      "subject-2",
      "subject-3",
    ]);
  });
});
