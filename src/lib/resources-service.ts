import {
  formatFileSize,
  type Resource,
  type ResourceStatus,
  type ResourceType,
} from "./resource-data";
import { getSupabaseClient, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase";

/**
 * Reads and writes real resources in the SemShare Supabase project.
 *
 * There is no fallback data: when the project is unreachable or a query fails
 * the error is propagated so the UI can show an honest error state instead of
 * invented resources.
 */

export const RESOURCE_FILE_BUCKET = "resource-files";

/** Must stay in step with the bucket's own file size limit. */
export const MAX_RESOURCE_FILE_BYTES = 25 * 1024 * 1024;

export const ALLOWED_RESOURCE_MIME_TYPES = ["application/pdf"] as const;

const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];

type DbResourceType = "notes" | "pyq" | "assignment" | "practical_material" | "youtube" | "other";

export type DbResourceStatus = "draft" | "pending_review" | "published" | "unpublished";

export const DB_RESOURCE_TYPES: Record<ResourceType, DbResourceType> = {
  Notes: "notes",
  PYQ: "pyq",
  Assignment: "assignment",
  "Practical Material": "practical_material",
  "YouTube Video/Playlist": "youtube",
  Other: "other",
};

const RESOURCE_TYPE_LABELS: Record<DbResourceType, ResourceType> = {
  notes: "Notes",
  pyq: "PYQ",
  assignment: "Assignment",
  practical_material: "Practical Material",
  youtube: "YouTube Video/Playlist",
  other: "Other",
};

const RESOURCE_STATUS_LABELS: Record<DbResourceStatus, ResourceStatus> = {
  draft: "Draft",
  pending_review: "Pending Review",
  published: "Published",
  unpublished: "Unpublished",
};

const STATUS_TO_DB: Record<ResourceStatus, DbResourceStatus> = {
  Published: "published",
  Draft: "draft",
  Unpublished: "unpublished",
  "Pending Review": "pending_review",
};

/** Shown when a contributor has no public profile row to read a name from. */
const UNKNOWN_CONTRIBUTOR = "SemShare student";

interface NamedRow {
  name?: string | null;
}

interface LabelRow {
  label?: string | null;
}

interface TitleRow {
  title?: string | null;
}

interface TagJoinRow {
  tags?: NamedRow | NamedRow[] | null;
}

interface ResourceRow {
  id: string;
  owner_id: string | null;
  title: string;
  description: string | null;
  resource_type: DbResourceType;
  status: DbResourceStatus;
  external_url: string | null;
  storage_path: string | null;
  mime_type: string | null;
  size_bytes: number | string | null;
  version: number | null;
  created_at: string;
  updated_at: string;
  university_label: string | null;
  college_label: string | null;
  course_label: string | null;
  branch_label: string | null;
  batch_label: string | null;
  semester_label: string | null;
  subject_label: string | null;
  unit_label: string | null;
  universities?: NamedRow | NamedRow[] | null;
  colleges?: NamedRow | NamedRow[] | null;
  courses?: NamedRow | NamedRow[] | null;
  branches?: NamedRow | NamedRow[] | null;
  schemes?: NamedRow | NamedRow[] | null;
  admission_batches?: LabelRow | LabelRow[] | null;
  semesters?: LabelRow | LabelRow[] | null;
  subjects?: NamedRow | NamedRow[] | null;
  units?: TitleRow | TitleRow[] | null;
  resource_tags?: TagJoinRow[] | null;
}

interface PublicProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
}

/**
 * Columns to fetch. Contributor names come from the `public_profiles` view in a
 * second query, because `profiles` itself is owner-only and therefore cannot be
 * embedded from a published-resource query.
 */
const RESOURCE_SELECT = [
  "id",
  "owner_id",
  "title",
  "description",
  "resource_type",
  "status",
  "external_url",
  "storage_path",
  "mime_type",
  "size_bytes",
  "version",
  "created_at",
  "updated_at",
  "university_label",
  "college_label",
  "course_label",
  "branch_label",
  "batch_label",
  "semester_label",
  "subject_label",
  "unit_label",
  "universities(name)",
  "colleges(name)",
  "courses(name)",
  "branches(name)",
  "schemes(name)",
  "admission_batches(label)",
  "semesters(label)",
  "subjects(name)",
  "units(title)",
  "resource_tags(tags(name))",
].join(",");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Deterministic date label so server and client renders agree. */
function formatDay(iso: string | null): string {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const month = MONTHS[date.getUTCMonth()] ?? "";
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${month} ${day}, ${date.getUTCFullYear()}`;
}

/** PostgREST returns a to-one embed as an object, but tolerate an array too. */
function embedValue<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value ?? undefined;
}

function namedValue(value: NamedRow | NamedRow[] | null | undefined): string {
  return embedValue(value)?.name ?? "";
}

function labelValue(value: LabelRow | LabelRow[] | null | undefined): string {
  return embedValue(value)?.label ?? "";
}

function titleValue(value: TitleRow | TitleRow[] | null | undefined): string {
  return embedValue(value)?.title ?? "";
}

function toTags(rows: TagJoinRow[] | null | undefined): string[] {
  if (!rows) {
    return [];
  }
  const names: string[] = [];
  for (const row of rows) {
    const name = namedValue(row.tags);
    if (name) {
      names.push(name);
    }
  }
  return names;
}

function toNumber(value: number | string | null): number {
  if (value === null) {
    return 0;
  }
  const parsed = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function fileNameFromPath(path: string): string {
  if (!path) {
    return "";
  }
  const segments = path.split("/");
  return segments[segments.length - 1] ?? "";
}

function mapResourceRow(
  row: ResourceRow,
  viewerId: string | null,
  owners: Map<string, PublicProfileRow>,
): Resource {
  const storagePath = row.storage_path ?? "";
  const owner = row.owner_id ? owners.get(row.owner_id) : undefined;

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    type: RESOURCE_TYPE_LABELS[row.resource_type] ?? "Other",
    tags: toTags(row.resource_tags),
    status: RESOURCE_STATUS_LABELS[row.status] ?? "Draft",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    uploadDate: formatDay(row.created_at),
    updatedDate: formatDay(row.updated_at),
    ownerId: row.owner_id,
    owner: owner?.display_name?.trim() || UNKNOWN_CONTRIBUTOR,
    ownerAvatarUrl: owner?.avatar_url ?? null,
    isMine: Boolean(viewerId && row.owner_id === viewerId),
    version: row.version ?? 1,
    storagePath,
    fileName: fileNameFromPath(storagePath),
    mimeType: row.mime_type ?? "",
    sizeBytes: toNumber(row.size_bytes),
    hasFile: storagePath.length > 0,
    externalUrl: row.external_url ?? "",
    helpfulVotes: 0,
    university: row.university_label ?? namedValue(row.universities),
    college: row.college_label ?? namedValue(row.colleges),
    course: row.course_label ?? namedValue(row.courses),
    branch: row.branch_label ?? namedValue(row.branches),
    scheme: namedValue(row.schemes),
    batch: row.batch_label ?? labelValue(row.admission_batches),
    semester: row.semester_label ?? labelValue(row.semesters),
    subject: row.subject_label ?? namedValue(row.subjects),
    unit: row.unit_label ?? titleValue(row.units),
  };
}

function readableError(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error) {
    const message = String((error as { message: unknown }).message ?? "").trim();
    if (message) {
      return `${fallback} (${message})`;
    }
  }
  return fallback;
}

function clientOrThrow() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("SemShare is not connected to its database in this browser session.");
  }
  return client;
}

/**
 * Display names and avatars for the given owners, read from the restricted
 * `public_profiles` view. A failure here only costs a contributor label, so it
 * never fails the resource list itself.
 */
async function loadOwners(ownerIds: string[]): Promise<Map<string, PublicProfileRow>> {
  const owners = new Map<string, PublicProfileRow>();
  const unique = [...new Set(ownerIds.filter(Boolean))];
  if (unique.length === 0) {
    return owners;
  }

  try {
    const client = clientOrThrow();
    const { data, error } = await client
      .from("public_profiles")
      .select("id, display_name, avatar_url")
      .in("id", unique);
    if (error) {
      return owners;
    }

    const profileRows = (data as unknown as PublicProfileRow[] | null) ?? [];
    const pathsByOwner = new Map<string, string>();
    const uniquePaths = new Set<string>();

    for (const row of profileRows) {
      if (!row.avatar_url) {
        owners.set(row.id, row);
        continue;
      }

      let avatarPath = row.avatar_url;
      if (avatarPath.startsWith("http")) {
        const publicMarker = "/object/public/avatars/";
        const signedMarker = "/object/sign/avatars/";
        const marker = avatarPath.includes(publicMarker) ? publicMarker : signedMarker;
        const markerIndex = avatarPath.indexOf(marker);
        avatarPath = markerIndex >= 0
          ? decodeURIComponent(avatarPath.slice(markerIndex + marker.length).split("?")[0])
          : "";
      }

      if (avatarPath) {
        pathsByOwner.set(row.id, avatarPath);
        uniquePaths.add(avatarPath);
      } else {
        owners.set(row.id, { ...row, avatar_url: null });
      }
    }

    // Sign all contributor avatars in one Storage request rather than one
    // request per student. This avoids an N+1 network pattern on large lists.
    if (uniquePaths.size > 0) {
      const paths = [...uniquePaths];
      const { data: signedRows, error: signingError } = await client.storage
        .from("avatars")
        .createSignedUrls(paths, 60 * 60);
      const signedByPath = new Map<string, string>();
      if (!signingError) {
        for (const signed of signedRows ?? []) {
          if (signed.path && signed.signedUrl) {
            signedByPath.set(signed.path, signed.signedUrl);
          }
        }
      }

      for (const row of profileRows) {
        const avatarPath = pathsByOwner.get(row.id);
        owners.set(row.id, {
          ...row,
          avatar_url: avatarPath ? signedByPath.get(avatarPath) ?? null : row.avatar_url,
        });
      }
    }
  } catch {
    // Contributor names are cosmetic; the resources themselves already loaded.
  }

  return owners;
}

async function mapRows(rows: ResourceRow[], viewerId: string | null): Promise<Resource[]> {
  const owners = await loadOwners(rows.map((row) => row.owner_id ?? ""));
  return rows.map((row) => mapResourceRow(row, viewerId, owners));
}

/** Published resources, newest update first. */
export async function fetchPublishedResources(viewerId: string | null = null): Promise<Resource[]> {
  const client = clientOrThrow();
  const { data, error } = await client
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("status", "published")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(readableError(error, "Could not load the resource library"));
  }

  const resources = await mapRows((data as unknown as ResourceRow[] | null) ?? [], viewerId);

  // The Edge Function returns aggregate helpful-vote counts only. Voter identities remain private.
  try {
    const { data: popularity, error: popularityError } = await client.functions.invoke(
      "resource-voting",
      { body: { action: "resource-popularity" } },
    );
    if (popularityError) throw popularityError;
    const counts = popularity?.counts as Record<string, unknown> | undefined;
    if (counts) {
      return resources.map((resource) => {
        const count = Number(counts[resource.id] ?? 0);
        return { ...resource, helpfulVotes: Number.isFinite(count) ? Math.max(0, count) : 0 };
      });
    }
  } catch (error) {
    // Keep the library usable if popularity metrics are temporarily unavailable.
    console.warn("Could not load resource popularity counts.", error);
  }

  return resources;
}

/**
 * One resource by id, as the signed-in viewer is allowed to see it.
 *
 * Row Level Security already limits unpublished rows to their owner, so an id
 * the viewer cannot see simply comes back as null instead of leaking a draft.
 */
export async function fetchResourceForViewer(
  id: string,
  viewerId: string | null,
): Promise<Resource | null> {
  const client = clientOrThrow();
  const { data, error } = await client
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(readableError(error, "Could not load this resource"));
  }
  if (!data) {
    return null;
  }

  const row = data as unknown as ResourceRow;
  if (row.status !== "published" && (!viewerId || row.owner_id !== viewerId)) {
    return null;
  }

  const [resource] = await mapRows([row], viewerId);
  return resource ?? null;
}

/**
 * Every resource owned by the signed-in user, whatever its status. Row Level
 * Security lets an owner read their own drafts, so this is the only place
 * unpublished content is visible outside the owner's own pages.
 */
export async function fetchOwnResources(userId: string): Promise<Resource[]> {
  if (!userId) {
    return [];
  }
  const client = clientOrThrow();
  const { data, error } = await client
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(readableError(error, "Could not load your uploads"));
  }

  return mapRows((data as unknown as ResourceRow[] | null) ?? [], userId);
}

export interface ResourceFileValidation {
  ok: boolean;
  message: string;
}

/** Client-side guard mirroring the bucket's MIME and size restrictions. */
export function validateResourceFile(file: File): ResourceFileValidation {
  if (!(ALLOWED_RESOURCE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: "Only PDF files can be uploaded." };
  }
  if (file.size > MAX_RESOURCE_FILE_BYTES) {
    return {
      ok: false,
      message: `This file is ${formatFileSize(file.size)}. The limit is ${formatFileSize(
        MAX_RESOURCE_FILE_BYTES,
      )}.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, message: "That file is empty." };
  }
  return { ok: true, message: "" };
}

export interface ExtractedUrlValidation {
  ok: boolean;
  message: string;
}

/** Only https YouTube links are accepted, matching the database constraint. */
export function validateExternalUrl(value: string): ExtractedUrlValidation {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return { ok: false, message: "Enter a full link, starting with https://" };
  }
  if (url.protocol !== "https:") {
    return { ok: false, message: "Only https links are accepted." };
  }
  if (!YOUTUBE_HOSTS.includes(url.hostname.toLowerCase())) {
    return { ok: false, message: "Only YouTube links are supported for linked resources." };
  }
  return { ok: true, message: "" };
}

function safeFileName(name: string): string {
  const cleaned = name
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
  return (cleaned || "resource.pdf").slice(-120);
}

interface UploadTarget {
  path: string;
  accessToken: string;
}

async function prepareUpload(
  ownerId: string,
  resourceId: string,
  file: File,
): Promise<UploadTarget> {
  const client = clientOrThrow();
  const { data, error } = await client.auth.getSession();
  const accessToken = data.session?.access_token;
  if (error || !accessToken) {
    throw new Error("Your session has expired. Sign in again before uploading.");
  }
  return { path: `${ownerId}/${resourceId}/${safeFileName(file.name)}`, accessToken };
}

/**
 * Uploads one object with genuine progress reporting.
 *
 * supabase-js's `upload()` cannot report progress, so this posts to the same
 * Storage endpoint directly with XMLHttpRequest.
 */
function uploadObject(
  file: File,
  target: UploadTarget,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) {
      reject(new Error("SemShare is not connected to its file storage."));
      return;
    }

    const endpoint = `${SUPABASE_URL}/storage/v1/object/${RESOURCE_FILE_BUCKET}/${encodeURI(
      target.path,
    )}`;
    const request = new XMLHttpRequest();
    if (signal?.aborted) {
      reject(new DOMException("Upload cancelled by the user.", "AbortError"));
      return;
    }
    signal?.addEventListener("abort", () => request.abort(), { once: true });
    request.open("POST", endpoint, true);
    request.setRequestHeader("authorization", `Bearer ${target.accessToken}`);
    request.setRequestHeader("apikey", SUPABASE_PUBLIC_KEY);
    request.setRequestHeader("content-type", file.type || "application/pdf");
    request.setRequestHeader("x-upsert", "false");

    request.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress?.(100);
        resolve();
        return;
      }
      let message = `Upload failed (${request.status})`;
      try {
        const parsed = JSON.parse(request.responseText) as { message?: string; error?: string };
        const detail = parsed.message ?? parsed.error;
        if (detail) {
          message = `Upload failed: ${detail}`;
        }
      } catch {
        // Non-JSON body: keep the status-code message.
      }
      reject(new Error(message));
    };
    request.onerror = () =>
      reject(new Error("Upload failed — check your connection and try again."));
    request.onabort = () =>
      reject(new DOMException("Upload cancelled by the user.", "AbortError"));
    request.ontimeout = () => reject(new Error("Upload timed out. Try again."));

    request.send(file);
  });
}

export interface NewResourceInput {
  ownerId: string;
  title: string;
  description: string;
  resourceType: DbResourceType;
  universityId: string | null;
  collegeId: string | null;
  courseId: string | null;
  branchId: string | null;
  schemeId?: string | null;
  batchId: string | null;
  semesterId: string | null;
  subjectId: string | null;
  unitId?: string | null;
  externalUrl?: string | null;
  universityLabel?: string | null;
  collegeLabel?: string | null;
  courseLabel?: string | null;
  branchLabel?: string | null;
  batchLabel?: string | null;
  semesterLabel?: string | null;
  subjectLabel?: string | null;
  unitLabel?: string | null;
  /**
   * When true the resource is created already published; when omitted or false
   * it is created as a private draft. Defaults to a draft so a resource is never
   * published unless the contributor explicitly asks for it.
   */
  publish?: boolean;
}

/**
 * The outcome of creating a resource: the new id and the status the database
 * actually stored, so the UI can report the real result rather than assume one.
 */
export interface CreatedResource {
  id: string;
  status: DbResourceStatus | "";
}

/**
 * Creates a file-backed resource as a private draft, or published when the
 * contributor explicitly asked for immediate publication.
 *
 * The object is uploaded first (Storage keys on the owner id in the path), then
 * the row is inserted. If the insert fails the just-uploaded object is removed
 * so no orphaned file is left behind.
 */
export async function createUploadedResource(
  input: NewResourceInput,
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<CreatedResource> {
  const validation = validateResourceFile(file);
  if (!validation.ok) {
    throw new Error(validation.message);
  }

  const client = clientOrThrow();
  const resourceId = crypto.randomUUID();
  const target = await prepareUpload(input.ownerId, resourceId, file);

  try {
    await uploadObject(file, target, onProgress, signal);
  } catch (uploadError) {
    if (signal?.aborted) {
      // Best-effort cleanup in case Storage received the object just before abort.
      try {
        await client.storage.from(RESOURCE_FILE_BUCKET).remove([target.path]);
      } catch {
        // The upload was cancelled; there is no resource row to publish or save.
      }
      throw new DOMException("Upload cancelled by the user.", "AbortError");
    }
    throw uploadError;
  }

  // Cancellation is supported during the file transfer. Once the transfer is
  // complete, finish the database insert atomically rather than risk an
  // ambiguous cancellation after the resource row has been created.
  const { data, error } = await client
    .from("resources")
    .insert({
      id: resourceId,
      owner_id: input.ownerId,
      title: input.title,
      description: input.description,
      resource_type: input.resourceType,
      status: input.publish ? "published" : "draft",
      university_id: input.universityId,
      college_id: input.collegeId,
      course_id: input.courseId,
      branch_id: input.branchId,
      scheme_id: input.schemeId ?? null,
      batch_id: input.batchId,
      semester_id: input.semesterId,
      subject_id: input.subjectId,
      unit_id: input.unitId ?? null,
      university_label: input.universityLabel ?? null,
      college_label: input.collegeLabel ?? null,
      course_label: input.courseLabel ?? null,
      branch_label: input.branchLabel ?? null,
      batch_label: input.batchLabel ?? null,
      semester_label: input.semesterLabel ?? null,
      subject_label: input.subjectLabel ?? null,
      unit_label: input.unitLabel ?? null,
      external_url: null,
      storage_path: target.path,
      mime_type: file.type,
      size_bytes: file.size,
    })
    .select("status")
    .single();

  if (error) {
    // Roll back the upload so a failed insert cannot leave an orphaned object.
    try {
      await client.storage.from(RESOURCE_FILE_BUCKET).remove([target.path]);
    } catch {
      // Best effort: report the insert failure, which is the actionable one.
    }
    throw new Error(readableError(error, "The file uploaded but its record could not be saved"));
  }

  const storedStatus = (data as unknown as { status: DbResourceStatus } | null)?.status
    ?? (input.publish ? "published" : "draft");
  return { id: resourceId, status: storedStatus };
}

/** Creates a link-only resource (validated HTTPS YouTube URL) as a draft or, when asked, published. */
export async function createLinkedResource(input: NewResourceInput): Promise<CreatedResource> {
  const url = (input.externalUrl ?? "").trim();
  const validation = validateExternalUrl(url);
  if (!validation.ok) {
    throw new Error(validation.message);
  }

  const client = clientOrThrow();
  const { data, error } = await client
    .from("resources")
    .insert({
      owner_id: input.ownerId,
      title: input.title,
      description: input.description,
      resource_type: input.resourceType,
      status: input.publish ? "published" : "draft",
      university_id: input.universityId,
      college_id: input.collegeId,
      course_id: input.courseId,
      branch_id: input.branchId,
      scheme_id: input.schemeId ?? null,
      batch_id: input.batchId,
      semester_id: input.semesterId,
      subject_id: input.subjectId,
      unit_id: input.unitId ?? null,
      university_label: input.universityLabel ?? null,
      college_label: input.collegeLabel ?? null,
      course_label: input.courseLabel ?? null,
      branch_label: input.branchLabel ?? null,
      batch_label: input.batchLabel ?? null,
      semester_label: input.semesterLabel ?? null,
      subject_label: input.subjectLabel ?? null,
      unit_label: input.unitLabel ?? null,
      external_url: url,
      storage_path: null,
      mime_type: null,
      size_bytes: null,
    })
    .select("id, status")
    .single();

  if (error) {
    throw new Error(readableError(error, "Could not save your resource"));
  }

  const row = data as unknown as { id: string; status: DbResourceStatus };
  return { id: row.id, status: row.status };
}

/** Owner-only status change. Owners may publish their own uploads directly. */
export async function setResourceStatus(resourceId: string, status: ResourceStatus): Promise<void> {
  const client = clientOrThrow();
  const { error } = await client
    .from("resources")
    .update({ status: STATUS_TO_DB[status] })
    .eq("id", resourceId);

  if (error) {
    throw new Error(readableError(error, "Could not update this resource"));
  }
}

/**
 * Deletes a resource: the database row first, then its Storage object.
 *
 * If the Storage cleanup fails the row is already gone (so no published
 * resource can point at a missing file) and the caller is told, so the owner
 * learns that a file may need cleaning up later.
 */
export async function deleteResource(
  resource: Pick<Resource, "id" | "storagePath">,
): Promise<{ storageCleanupFailed: boolean }> {
  const client = clientOrThrow();
  const { error } = await client.from("resources").delete().eq("id", resource.id);

  if (error) {
    throw new Error(readableError(error, "Could not delete this resource"));
  }

  if (resource.storagePath) {
    try {
      const { error: removeError } = await client.storage
        .from(RESOURCE_FILE_BUCKET)
        .remove([resource.storagePath]);
      if (removeError) {
        return { storageCleanupFailed: true };
      }
    } catch {
      return { storageCleanupFailed: true };
    }
  }

  return { storageCleanupFailed: false };
}

/** Short-lived signed URL for a private file. Never a public object URL. */
export async function createResourceFileUrl(
  storagePath: string,
  expiresInSeconds = 60,
): Promise<string> {
  const client = clientOrThrow();
  const { data, error } = await client.storage
    .from(RESOURCE_FILE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(readableError(error, "Could not create a secure link for this file"));
  }

  return data.signedUrl;
}
