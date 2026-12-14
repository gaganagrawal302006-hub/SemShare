import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { getSupabaseClient, isSupabaseConfigured } from "./supabase";

/**
 * Auth state for the app.
 *
 * The session is persisted by supabase-js (localStorage) and restored on load,
 * so a signed-in visitor stays signed in across reloads. `status` starts as
 * "loading" whenever a project is configured, and only the browser can resolve
 * it — during server rendering the provider stays in the loading state, which
 * keeps server and first client render identical.
 */

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: "Not verified",
  pending: "Verification pending",
  verified: "Verified student",
  rejected: "Verification rejected",
};

export interface ProfileAcademicPath {
  university: string;
  college: string;
  course: string;
  branch: string;
  batch: string;
  semester: string;
}

export interface AppProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  universityId: string | null;
  collegeId: string | null;
  courseId: string | null;
  branchId: string | null;
  batchId: string | null;
  semesterId: string | null;
  verificationStatus: VerificationStatus;
  academic: ProfileAcademicPath;
}

export interface ProfileUpdate {
  display_name?: string;
  avatar_url?: string | null;
  university_id?: string | null;
  college_id?: string | null;
  course_id?: string | null;
  branch_id?: string | null;
  batch_id?: string | null;
  semester_id?: string | null;
}

interface AuthContextValue {
  /** True once the initial session lookup has finished. */
  status: "loading" | "ready";
  configured: boolean;
  user: User | null;
  session: Session | null;
  profile: AppProfile | null;
  profileLoading: boolean;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: ProfileUpdate) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROFILE_SELECT = [
  "id",
  "display_name",
  "avatar_url",
  "university_id",
  "college_id",
  "course_id",
  "branch_id",
  "batch_id",
  "semester_id",
  "verification_status",
  "universities(name)",
  "colleges(name)",
  "courses(name)",
  "branches(name)",
  "admission_batches(label)",
  "semesters(label)",
].join(",");

const VERIFICATION_VALUES: readonly VerificationStatus[] = [
  "unverified",
  "pending",
  "verified",
  "rejected",
];

interface NamedRow {
  name?: string | null;
}

interface LabelRow {
  label?: string | null;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  university_id: string | null;
  college_id: string | null;
  course_id: string | null;
  branch_id: string | null;
  batch_id: string | null;
  semester_id: string | null;
  verification_status: string | null;
  universities?: NamedRow | NamedRow[] | null;
  colleges?: NamedRow | NamedRow[] | null;
  courses?: NamedRow | NamedRow[] | null;
  branches?: NamedRow | NamedRow[] | null;
  admission_batches?: LabelRow | LabelRow[] | null;
  semesters?: LabelRow | LabelRow[] | null;
}

function embed<T>(value: T | T[] | null | undefined): T | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value ?? undefined;
}

function toVerificationStatus(value: string | null): VerificationStatus {
  return VERIFICATION_VALUES.includes(value as VerificationStatus)
    ? (value as VerificationStatus)
    : "unverified";
}

function mapProfile(row: ProfileRow): AppProfile {
  return {
    id: row.id,
    displayName: row.display_name?.trim() || "New member",
    avatarUrl: row.avatar_url,
    universityId: row.university_id,
    collegeId: row.college_id,
    courseId: row.course_id,
    branchId: row.branch_id,
    batchId: row.batch_id,
    semesterId: row.semester_id,
    verificationStatus: toVerificationStatus(row.verification_status),
    academic: {
      university: embed(row.universities)?.name ?? "",
      college: embed(row.colleges)?.name ?? "",
      course: embed(row.courses)?.name ?? "",
      branch: embed(row.branches)?.name ?? "",
      batch: embed(row.admission_batches)?.label ?? "",
      semester: embed(row.semesters)?.label ?? "",
    },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Deterministic on both server and client: with no project configured there
  // is no session to wait for.
  const [status, setStatus] = useState<"loading" | "ready">(
    isSupabaseConfigured ? "loading" : "ready",
  );
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AppProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    let active = true;

    void client.auth.getSession().then(({ data }) => {
      if (!active) {
        return;
      }
      setSession(data.session);
      setStatus("ready");
    });

    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setStatus("ready");
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadProfile = useCallback(async (id: string): Promise<void> => {
    const client = getSupabaseClient();
    if (!client) {
      setProfile(null);
      return;
    }

    const { data, error } = await client
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.warn("[SemShare] Could not load profile.", error);
      setProfile(null);
      return;
    }

    // The project has no generated database types yet, so the row shape is
    // asserted here; it mirrors the columns listed in PROFILE_SELECT.
    setProfile(data ? mapProfile(data as unknown as ProfileRow) : null);
  }, []);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    let active = true;
    setProfileLoading(true);

    void loadProfile(userId).finally(() => {
      if (active) {
        setProfileLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [userId, loadProfile]);

  const refreshProfile = useCallback(async (): Promise<void> => {
    if (userId) {
      await loadProfile(userId);
    }
  }, [userId, loadProfile]);

  const updateProfile = useCallback(
    async (patch: ProfileUpdate): Promise<void> => {
      const client = getSupabaseClient();
      if (!client || !userId) {
        throw new Error("You need to be signed in to update your profile.");
      }

      const { error } = await client.from("profiles").update(patch).eq("id", userId);
      if (error) {
        throw error;
      }

      await loadProfile(userId);
    },
    [userId, loadProfile],
  );

  const signOut = useCallback(async (): Promise<void> => {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }
    await client.auth.signOut();
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      configured: isSupabaseConfigured,
      user: session?.user ?? null,
      session,
      profile,
      profileLoading,
      refreshProfile,
      updateProfile,
      signOut,
    }),
    [status, session, profile, profileLoading, refreshProfile, updateProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}
