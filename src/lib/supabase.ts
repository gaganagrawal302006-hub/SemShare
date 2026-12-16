import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client.
 *
 * The project is configured through Vite env vars (Lovable injects `VITE_*`):
 *   VITE_SUPABASE_URL              e.g. https://<ref>.supabase.co
 *   VITE_SUPABASE_ANON_KEY         the public anon/publishable key
 *   VITE_SUPABASE_PUBLISHABLE_KEY  alternative name for the same key
 *
 * Only public values belong here. Never put a service-role key in a VITE_*
 * variable: everything Vite inlines is shipped to the browser.
 *
 * When the project is not configured yet the app still renders, but every
 * Supabase-backed read returns empty and shows an honest "not connected" state
 * instead of invented data.
 */

function readEnv(key: string): string | undefined {
  const value = import.meta.env?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

export const SUPABASE_URL = readEnv("VITE_SUPABASE_URL");

export const SUPABASE_PUBLIC_KEY =
  readEnv("VITE_SUPABASE_ANON_KEY") ?? readEnv("VITE_SUPABASE_PUBLISHABLE_KEY");

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);

let client: SupabaseClient | null = null;

/**
 * Returns the shared browser client, or `null` when the project is not
 * configured or when called during server rendering (there is no DOM storage
 * on the server, and session reads must happen in the browser).
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || typeof window === "undefined") {
    return null;
  }

  if (!client) {
    const isCollegeVerificationCallback =
      new URLSearchParams(window.location.search).has("collegeVerification");
    client = createClient(SUPABASE_URL as string, SUPABASE_PUBLIC_KEY as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // The college-mail callback uses a separate temporary client so it
        // cannot replace the student's primary SemShare session.
        detectSessionInUrl: !isCollegeVerificationCallback,
      },
    });
  }

  return client;
}
