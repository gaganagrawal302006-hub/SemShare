import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Resource, ResourceStatus } from "./resource-data";
import {
  createLinkedResource,
  createUploadedResource,
  deleteResource,
  fetchOwnResources,
  fetchResourceForViewer,
  fetchPublishedResources,
  setResourceStatus,
  type NewResourceInput,
} from "./resources-service";

/**
 * React Query wrappers around the resource service.
 *
 * There is no seeded or placeholder data: a query starts empty, shows a loading
 * state, and surfaces a real error when the backend fails.
 */

const RESOURCE_QUERY_ROOT = ["resources"] as const;

export interface PublishedResourcesState {
  resources: Resource[];
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

export function usePublishedResources(viewerId: string | null): PublishedResourcesState {
  const query = useQuery({
    queryKey: [...RESOURCE_QUERY_ROOT, "published", viewerId],
    queryFn: () => fetchPublishedResources(viewerId),
  });

  return {
    resources: query.data ?? [],
    isPending: query.isPending,
    isError: query.isError,
    error: (query.error as Error | null) ?? null,
    refetch: () => void query.refetch(),
  };
}

export interface ResourceDetailState {
  resource: Resource | null;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useResourceDetail(id: string, viewerId: string | null): ResourceDetailState {
  const query = useQuery({
    queryKey: [...RESOURCE_QUERY_ROOT, "detail", id, viewerId],
    queryFn: () => fetchResourceForViewer(id, viewerId),
    enabled: Boolean(id),
  });

  return {
    resource: query.data ?? null,
    isPending: query.isPending,
    isError: query.isError,
    error: (query.error as Error | null) ?? null,
    refetch: () => void query.refetch(),
  };
}

export interface OwnResourcesState {
  resources: Resource[];
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/** The signed-in user's own resources, drafts included. */
export function useOwnResources(userId: string | null): OwnResourcesState {
  const query = useQuery({
    queryKey: [...RESOURCE_QUERY_ROOT, "mine", userId],
    queryFn: () => fetchOwnResources(userId as string),
    enabled: Boolean(userId),
  });

  return {
    resources: query.data ?? [],
    isPending: Boolean(userId) && query.isPending,
    isError: query.isError,
    error: (query.error as Error | null) ?? null,
    refetch: () => void query.refetch(),
  };
}

function useInvalidateResources() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: RESOURCE_QUERY_ROOT });
}

export interface CreateResourceVariables {
  input: NewResourceInput;
  file?: File | null;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/** Creates a resource, uploading the file first when one is supplied. */
export function useCreateResource() {
  const invalidate = useInvalidateResources();
  return useMutation({
    mutationFn: ({ input, file, onProgress, signal }: CreateResourceVariables) =>
      file ? createUploadedResource(input, file, onProgress, signal) : createLinkedResource(input),
    onSuccess: () => {
      void invalidate();
    },
  });
}

export function useUpdateResourceStatus() {
  const invalidate = useInvalidateResources();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ResourceStatus }) =>
      setResourceStatus(id, status),
    onSuccess: () => {
      void invalidate();
    },
  });
}

export function useDeleteResource() {
  const invalidate = useInvalidateResources();
  return useMutation({
    mutationFn: (resource: Pick<Resource, "id" | "storagePath">) => deleteResource(resource),
    onSuccess: () => {
      void invalidate();
    },
  });
}
