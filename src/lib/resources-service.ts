import {
  DEMO_RESOURCES,
  isResourceDiscoverable,
  type Resource,
  type ResourceStatus,
  type ResourceType,
} from "./resource-data";
import { getSupabaseClient } from "./supabase";

/**
 * Reads public resources from Supabase and maps the normalised rows back onto
 * the app's existing `Resource` view model, so browse, detail and home keep
 * working unchanged.
 *
 * When the project is not configured (or a request fails) the bundled demo
 * fixtures are returned instead. `source` tells the caller which one it got, so
 * the UI can be honest about it.
 */

export type ResourceSource = "supabase" | "demo";

export interface ResourceListResult {
  resources: Resource[];
  source: ResourceSource;
}

export interface ResourceDetailResult {
  resource: Resource | undefined;
  source: ResourceSource;
}

type DbResourceType = "notes" | "pyq" | "assignment" | "practical_material" | "youtube" | "other";

type DbResourceStatus = "draft" | "pending_review" | "published" | "unpublished";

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

/** Contributor label for seeded rows that have no account owner. */
const LIBRARY_CONTRIBUTOR = "SemShare library";

interface NamedRow {
  name?: string | null;
}

interface LabelRow {
  label?: string | null;
}

interface TitleRow {
  title?: string | null;
}

interface ProfileRow {
  display_name?: string | null;
}

interface TagJoinRow {
  tags?: NamedRow | NamedRow[] | null;
}

interface ResourceRow {
  id: string;
  title: string;
  description: string | null;
  resource_type: DbResourceType;
  status: DbResourceStatus;
  owner_id: string | null;
  external_url: string | null;
  file_name: string | null;
  file_size_mb: number | string | null;
  version: number | null;
  created_at: string;
  updated_at: string;
  universities?: NamedRow | NamedRow[] | null;
  colleges?: NamedRow | NamedRow[] | null;
  courses?: NamedRow | NamedRow[] | null;
  branches?: NamedRow | NamedRow[] | null;
  schemes?: NamedRow | NamedRow[] | null;
  admission_batches?: LabelRow | LabelRow[] | null;
  semesters?: LabelRow | LabelRow[] | null;
  subjects?: NamedRow | NamedRow[] | null;
  units?: TitleRow | TitleRow[] | null;
  profiles?: ProfileRow | ProfileRow[] | null;
  resource_tags?: TagJoinRow[] | null;
}

// Columns to fetch. Academic parents are embedded so the view model can show
// names instead of foreign-key ids. Only the public display name is read from
// profiles — never anything private.
const RESOURCE_SELECT = [
  "id",
  "title",
  "description",
  "resource_type",
  "status",
  "owner_id",
  "external_url",
  "file_name",
  "file_size_mb",
  "version",
  "created_at",
  "updated_at",
  "universities(name)",
  "colleges(name)",
  "courses(name)",
  "branches(name)",
  "schemes(name)",
  "admission_batches(label)",
  "semesters(label)",
  "subjects(name)",
  "units(title)",
  "profiles(display_name)",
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

function toFileSizeMb(value: number | string | null): number {
  if (value === null) {
    return 0;
  }
  const parsed = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toResourceType(value: DbResourceType): ResourceType {
  return RESOURCE_TYPE_LABELS[value] ?? "Other";
}

function toResourceStatus(value: DbResourceStatus): ResourceStatus {
  return RESOURCE_STATUS_LABELS[value] ?? "Draft";
}

function mapResourceRow(row: ResourceRow): Resource {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    type: toResourceType(row.resource_type),
    status: toResourceStatus(row.status),
    tags: toTags(row.resource_tags),
    fileName: row.file_name ?? "",
    fileSize: toFileSizeMb(row.file_size_mb),
    externalUrl: row.external_url ?? "",
    // Ratings, reviews and helpful votes are not modelled in Phase 3 yet, so a
    // database-backed resource shows as unrated instead of inventing numbers.
    rating: 0,
    reviewCount: 0,
    helpfulVotes: 0,
    uploadDate: formatDay(row.created_at),
    updatedDate: formatDay(row.updated_at),
    owner: embedValue(row.profiles)?.display_name ?? LIBRARY_CONTRIBUTOR,
    // Ownership is resolved against the signed-in user elsewhere; the public
    // feed never claims a resource belongs to the viewer.
    isMine: false,
    version: row.version ?? 1,
    university: namedValue(row.universities),
    college: namedValue(row.colleges),
    course: namedValue(row.courses),
    branch: namedValue(row.branches),
    scheme: namedValue(row.schemes),
    batch: labelValue(row.admission_batches),
    semester: labelValue(row.semesters),
    subject: namedValue(row.subjects),
    unit: titleValue(row.units),
  };
}

function demoPublishedResources(): Resource[] {
  return DEMO_RESOURCES.filter(isResourceDiscoverable);
}

function demoPublishedResource(id: string): Resource | undefined {
  return DEMO_RESOURCES.find((resource) => resource.id === id && isResourceDiscoverable(resource));
}

function warn(scope: string, error: unknown): void {
  console.warn(`[SemShare] ${scope} — falling back to demo data.`, error);
}

export async function fetchPublishedResources(): Promise<ResourceListResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { resources: demoPublishedResources(), source: "demo" };
  }

  // The project has no generated database types yet, so rows are asserted to
  // the shape listed in RESOURCE_SELECT.
  const { data, error } = await client
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("status", "published")
    .order("updated_at", { ascending: false });

  if (error) {
    warn("Could not read resources", error);
    return { resources: demoPublishedResources(), source: "demo" };
  }

  const rows = (data as unknown as ResourceRow[] | null) ?? [];
  return { resources: rows.map(mapResourceRow), source: "supabase" };
}

export async function fetchPublishedResourceById(id: string): Promise<ResourceDetailResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { resource: demoPublishedResource(id), source: "demo" };
  }

  const { data, error } = await client
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    // Invalid ids (for example the demo "resource-1" keys) surface as an
    // error here; falling back keeps those links working.
    warn("Could not read resource", error);
    return { resource: demoPublishedResource(id), source: "demo" };
  }

  const row = data as unknown as ResourceRow | null;
  return {
    resource: row ? mapResourceRow(row) : undefined,
    source: "supabase",
  };
}

/**
 * Every resource owned by the signed-in user, whatever its status. Row Level
 * Security allows an owner to read their own drafts, so this is the one place
 * unpublished content is visible outside the editor.
 */
export async function fetchOwnResources(userId: string): Promise<Resource[]> {
  const client = getSupabaseClient();
  if (!client || !userId) {
    return [];
  }

  const { data, error } = await client
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    warn("Could not read your resources", error);
    return [];
  }

  const rows = (data as unknown as ResourceRow[] | null) ?? [];
  return rows.map(mapResourceRow);
}
