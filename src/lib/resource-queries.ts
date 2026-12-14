import { useQuery } from "@tanstack/react-query";

import { DEMO_RESOURCES, isResourceDiscoverable, type Resource } from "./resource-data";
import {
  fetchOwnResources,
  fetchPublishedResourceById,
  fetchPublishedResources,
  type ResourceSource,
} from "./resources-service";

/**
 * React Query wrappers around the resource service.
 *
 * The bundled demo set is supplied as `initialData`, so server rendering and
 * the first client render always show the same content (no hydration mismatch)
 * and the page is never blank. When a Supabase project is configured the query
 * refreshes in the background and the view swaps to live data.
 */

const DEMO_PUBLISHED_RESOURCES = DEMO_RESOURCES.filter(isResourceDiscoverable);

export interface PublishedResourcesState {
  resources: Resource[];
  source: ResourceSource;
}

export function usePublishedResources(): PublishedResourcesState {
  const query = useQuery({
    queryKey: ["resources", "published"],
    queryFn: fetchPublishedResources,
    initialData: { resources: DEMO_PUBLISHED_RESOURCES, source: "demo" as const },
  });

  return { resources: query.data.resources, source: query.data.source };
}

export interface PublishedResourceState {
  resource: Resource | undefined;
  source: ResourceSource | undefined;
  isPending: boolean;
}

export function usePublishedResource(id: string): PublishedResourceState {
  const demoMatch = DEMO_PUBLISHED_RESOURCES.find((resource) => resource.id === id);

  const query = useQuery({
    queryKey: ["resources", "published", id],
    queryFn: () => fetchPublishedResourceById(id),
    // Only seed when the demo set actually has this id, so an unknown or
    // database id shows a loading state instead of a wrong "not found".
    ...(demoMatch ? { initialData: { resource: demoMatch, source: "demo" as const } } : {}),
  });

  return {
    resource: query.data?.resource,
    source: query.data?.source,
    isPending: query.isPending,
  };
}

/**
 * The signed-in user's own resources, including drafts and items awaiting
 * review. Stays empty until a user id is available.
 */
export function useOwnResources(userId: string | null): Resource[] {
  const query = useQuery({
    queryKey: ["resources", "mine", userId],
    queryFn: () => fetchOwnResources(userId as string),
    enabled: Boolean(userId),
    initialData: [] as Resource[],
  });

  return query.data;
}
