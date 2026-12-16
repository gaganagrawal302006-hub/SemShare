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
  collegeVerificationStatus: "unverified" | "pending" | "verified" | "expired" | "rejected";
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
  university_name?: string | null;
  college_name?: string | null;
  course_name?: string | null;
  branch_name?: string | null;
  batch_label?: string | null;
  semester_label?: string | null;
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
  /** Starts the Google OAuth flow; the browser leaves the page on success. */
  signInWithGoogle: (destination?: string) => Promise<void>;
}

/**
 * Where the OAuth callback should send the user once Google returns. The
 * destination is kept in sessionStorage because the provider round-trip leaves
 * and re-enters the app, and Supabase appends its own query parameters to the
 * redirect URL.
 */
const OAUTH_REDIRECT_KEY = "semshare:oauth-redirect";

const DEFAULT_OAUTH_DESTINATION = "/dashboard";

function isSameOriginPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

/** Reads and clears the post-OAuth destination, falling back to the dashboard. */
export function consumeOAuthDestination(): string {
  try {
    const stored = window.sessionStorage.getItem(OAUTH_REDIRECT_KEY);
    if (stored) {
      window.sessionStorage.removeItem(OAUTH_REDIRECT_KEY);
      if (isSameOriginPath(stored)) {
        return stored;
      }
    }
  } catch {
    // sessionStorage can be unavailable (private browsing); use the default.
  }
  return DEFAULT_OAUTH_DESTINATION;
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
  "university_name",
  "college_name",
  "course_name",
  "branch_name",
  "batch_label",
  "semester_label",
  "verification_status",
  "college_verification_status",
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
  university_name: string | null;
  college_name: string | null;
  course_name: string | null;
  branch_name: string | null;
  batch_label: string | null;
  semester_label: string | null;
  verification_status: string | null;
  college_verification_status: string | null;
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
    collegeVerificationStatus: (["unverified", "pending", "verified", "expired", "rejected"].includes(row.college_verification_status ?? "")
      ? row.college_verification_status
      : "unverified") as AppProfile["collegeVerificationStatus"],
    academic: {
      university: row.university_name ?? embed(row.universities)?.name ?? "",
      college: row.college_name ?? embed(row.colleges)?.name ?? "",
      course: row.course_name ?? embed(row.courses)?.name ?? "",
      branch: row.branch_name ?? embed(row.branches)?.name ?? "",
      batch: row.batch_label ?? embed(row.admission_batches)?.label ?? "",
      semester: row.semester_label ?? embed(row.semesters)?.label ?? "",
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
    let authEventReceived = false;

    // Subscribe before restoring the persisted session so a newer sign-in or
    // sign-out event cannot be overwritten by a slower initial lookup.
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      authEventReceived = true;
      setSession(nextSession);
      setStatus("ready");
    });

    void client.auth.getSession()
      .then(({ data, error }) => {
        if (!active || authEventReceived) {
          return;
        }
        if (error) {
          console.warn("[SemShare] Could not restore the saved session.", error);
        }
        setSession(data.session);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active || authEventReceived) {
          return;
        }
        console.warn("[SemShare] Session restoration failed.", error);
        setSession(null);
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
    if (!data) {
      setProfile(null);
      return;
    }

    const mapped = mapProfile(data as unknown as ProfileRow);
    const storedAvatar = mapped.avatarUrl;
    // Render the profile as soon as its database row arrives. Avatar signing is
    // cosmetic and should not hold up dashboard/profile navigation.
    setProfile(mapped);

    if (storedAvatar) {
      void (async () => {
        try {
          let avatarPath = storedAvatar;
          if (avatarPath.startsWith("http")) {
            const publicMarker = "/object/public/avatars/";
            const signedMarker = "/object/sign/avatars/";
            const marker = avatarPath.includes(publicMarker) ? publicMarker : signedMarker;
            const markerIndex = avatarPath.indexOf(marker);
            avatarPath = markerIndex >= 0
              ? decodeURIComponent(avatarPath.slice(markerIndex + marker.length).split("?")[0])
              : "";
          }

          const signedUrl = avatarPath
            ? (await client.storage.from("avatars").createSignedUrl(avatarPath, 60 * 60)).data?.signedUrl ?? null
            : null;

          setProfile((current) =>
            current?.id === id && current.avatarUrl === storedAvatar
              ? { ...current, avatarUrl: signedUrl }
              : current,
          );
        } catch (avatarError) {
          console.warn("[SemShare] Could not prepare the profile avatar.", avatarError);
        }
      })();
    }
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

  const signInWithGoogle = useCallback(async (destination?: string): Promise<void> => {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error("Google sign-in isn't available because no Supabase project is configured.");
    }

    const target =
      destination && isSameOriginPath(destination) ? destination : DEFAULT_OAUTH_DESTINATION;
    try {
      window.sessionStorage.setItem(OAUTH_REDIRECT_KEY, target);
    } catch {
      // sessionStorage can be unavailable; the callback falls back to the dashboard.
    }

    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      throw error;
    }
    // On success the browser navigates to Google; nothing else to do here.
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
      signInWithGoogle,
    }),
    [
      status,
      session,
      profile,
      profileLoading,
      refreshProfile,
      updateProfile,
      signOut,
      signInWithGoogle,
    ],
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
