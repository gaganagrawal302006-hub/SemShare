import { describe, expect, it } from "vitest";

import { DEMO_RESOURCES } from "@/lib/resource-data";
import {
  DEFAULT_BROWSE_SEARCH,
  type BrowseSearch,
  filterResources,
  getPublishedResourceById,
  getPublishedResources,
  parseBrowseSearch,
  sortResources,
} from "@/lib/resource-query";

const PUBLISHED = getPublishedResources(DEMO_RESOURCES);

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
    expect(getPublishedResourceById(DEMO_RESOURCES, "resource-1")?.id).toBe("resource-1");
    expect(getPublishedResourceById(DEMO_RESOURCES, "resource-3")).toBeUndefined(); // Pending Review
    expect(getPublishedResourceById(DEMO_RESOURCES, "resource-4")).toBeUndefined(); // Draft
    expect(getPublishedResourceById(DEMO_RESOURCES, "resource-5")).toBeUndefined(); // Unpublished
    expect(getPublishedResourceById(DEMO_RESOURCES, "does-not-exist")).toBeUndefined();
  });

  it("normalises unknown search params back to safe defaults", () => {
    const parsed = parseBrowseSearch({ q: "  trees  ", type: "Bogus", sort: "nope" });

    expect(parsed.q).toBe("trees");
    expect(parsed.type).toBe("All");
    expect(parsed.sort).toBe("helpful");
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

  it("sorts by helpful votes, newest update and rating", () => {
    expect(sortResources(PUBLISHED, "helpful")[0]?.id).toBe("resource-7");
    expect(sortResources(PUBLISHED, "rating")[0]?.id).toBe("resource-7");
    expect(sortResources(PUBLISHED, "latest")[0]?.id).toBe("resource-1");
  });
});
