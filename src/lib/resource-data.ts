export type ResourceType =
  "Notes" | "PYQ" | "Assignment" | "Practical Material" | "YouTube Video/Playlist" | "Other";

export type ResourceStatus = "Published" | "Draft" | "Unpublished" | "Pending Review";

/**
 * View model shared by every resource surface (browse, detail, dashboard).
 *
 * Everything here is either read straight from the database or derived from it
 * — there are no placeholder metrics. Ratings, reviews and helpful votes are
 * deliberately absent: they are a later phase and are not shown rather than
 * faked.
 */
export interface Resource {
  id: string;
  title: string;
  description: string;
  type: ResourceType;
  tags: string[];
  status: ResourceStatus;
  /** ISO timestamps for sorting. */
  createdAt: string;
  updatedAt: string;
  /** Deterministic display labels derived from the timestamps above. */
  uploadDate: string;
  updatedDate: string;
  ownerId: string | null;
  owner: string;
  ownerAvatarUrl: string | null;
  isMine: boolean;
  version: number;
  /** Storage object path inside the private resource-files bucket; "" for link-only resources. */
  storagePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  /** True when the resource has a private file attached. */
  hasFile: boolean;
  externalUrl: string;
  helpfulVotes: number;
  university: string;
  college: string;
  course: string;
  branch: string;
  scheme: string;
  batch: string;
  semester: string;
  subject: string;
  unit: string;
}

export function isResourceDiscoverable(resource: Pick<Resource, "status">): boolean {
  return resource.status === "Published";
}

export const RESOURCE_TYPES: ResourceType[] = [
  "Notes",
  "PYQ",
  "Assignment",
  "Practical Material",
  "YouTube Video/Playlist",
  "Other",
];

export const RESOURCE_STATUSES: ResourceStatus[] = [
  "Published",
  "Draft",
  "Unpublished",
  "Pending Review",
];

/** Human-readable file size. Returns "" when there is nothing to describe. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(0)} KB`;
  }
  return `${(kb / 1024).toFixed(1)} MB`;
}
