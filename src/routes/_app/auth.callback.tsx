import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

import { AuthUnconfiguredNotice } from "@/components/auth-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { consumeOAuthDestination, useAuth } from "@/lib/auth-context";
import { getSupabaseClient, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/supabase";

export const Route = createFileRoute("/_app/auth/callback")({
  head: () => ({
    meta: [
      { title: "Finishing sign in — SemShare" },
      // A transient provider redirect has no business in search results.
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthCallbackPage,
});

/**
 * Reads the result the provider handed back. Supabase reports a failed exchange
 * in the query string (PKCE) or the fragment (implicit), and this page has to
 * surface that instead of looking like a silent no-op.
 */
function readProviderError(): string {
  const sources = [window.location.search, window.location.hash.replace(/^#/, "")];
  for (const source of sources) {
    const params = new URLSearchParams(source);
    const raw = params.get("error_description") ?? params.get("error");
    if (raw) {
      return raw.replace(/\+/g, " ");
    }
  }
  return "";
}

/**
 * Landing point for the Google round-trip. supabase-js exchanges the code while
 * the app boots, so this page only waits for the session lookup to settle, then
 * forwards to the page the visitor originally wanted.
 */
function AuthCallbackPage() {
  const { status, configured, user } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [collegeVerificationId, setCollegeVerificationId] = useState("");
  const handled = useRef(false);

  useEffect(() => {
    const providerError = readProviderError();
    if (providerError) setError(providerError);
    const verificationId = new URLSearchParams(window.location.search).get("collegeVerification");
    if (verificationId) setCollegeVerificationId(verificationId);
  }, []);

  useEffect(() => {
    if (!collegeVerificationId || status !== "ready" || error) return;
    if (!user) {
      setError("To complete college verification, open this email link in the same browser where you are signed in to SemShare. Sign in and request a new link if your session is no longer active.");
      return;
    }

    let active = true;
    const completeCollegeVerification = async () => {
      if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) throw new Error("SemShare authentication is not configured.");
      const primaryClient = getSupabaseClient();
      if (!primaryClient) throw new Error("Your SemShare session could not be found. Sign in and request a new verification link.");
      const temporaryClient = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
        auth: {
          storageKey: "semshare:college-email-confirmation",
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: true,
          flowType: "implicit",
        },
      });
      try {
        const { data: temporarySession, error: sessionError } = await temporaryClient.auth.getSession();
        if (sessionError) throw sessionError;
        const session = temporarySession.session;
        if (!session?.access_token || !session.user.email) {
          throw new Error("The college email confirmation link is invalid or expired. Request a new link from your profile.");
        }
        const { data, error: invokeError } = await primaryClient.functions.invoke("college-email-verification", {
          body: {
            action: "finish",
            challengeId: collegeVerificationId,
            email: session.user.email,
            collegeAccessToken: session.access_token,
          },
        });
        if (invokeError) throw invokeError;
        if (data?.error) throw new Error(data.error);
        if (active) window.location.replace("/profile?collegeVerified=1");
      } finally {
        await temporaryClient.auth.signOut().catch(() => undefined);
      }
    };

    void completeCollegeVerification().catch((verificationError) => {
      if (active) setError(verificationError instanceof Error ? verificationError.message : "College email verification failed.");
    });
    return () => { active = false; };
  }, [collegeVerificationId, status, user, error]);

  useEffect(() => {
    if (collegeVerificationId || handled.current || error || status !== "ready") {
      return;
    }

    handled.current = true;

    if (!user) {
      setError("Google sent you back without a session, so sign-in could not be completed.");
      return;
    }

    // `replace` keeps the OAuth parameters out of the back-button history.
    router.history.replace(consumeOAuthDestination());
  }, [status, user, error, router, collegeVerificationId]);

  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
        {!configured ? (
          <AuthUnconfiguredNotice />
        ) : error ? (
          <div className="space-y-4">
            <Alert variant="destructive">
              <ShieldAlert className="size-4" aria-hidden="true" />
              <AlertTitle>{collegeVerificationId ? "College email verification didn't complete" : "Sign-in didn't complete"}</AlertTitle>
              <AlertDescription>
                <p>{error}</p>
                <p className="mt-2">
                  {collegeVerificationId
                    ? "Your SemShare session is kept separate. Return to your profile and request a new college verification link."
                    : "Your account is unaffected. Go back to the sign-in page and try again."}
                </p>
              </AlertDescription>
            </Alert>
            <Button asChild size="lg" className="h-11 w-full">
              <Link to="/login">Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <div
            className="flex flex-col items-center gap-3 text-center"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
            <h1 className="font-display text-2xl text-foreground">Finishing sign in…</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {collegeVerificationId
                ? "Confirming your college email without changing your SemShare account…"
                : "Just a moment while we connect the account you chose."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
