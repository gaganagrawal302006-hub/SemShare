import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AuthUnconfiguredNotice } from "@/components/auth-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { consumeOAuthDestination, useAuth } from "@/lib/auth-context";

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
  const handled = useRef(false);

  useEffect(() => {
    const providerError = readProviderError();
    if (providerError) {
      setError(providerError);
    }
  }, []);

  useEffect(() => {
    if (handled.current || error || status !== "ready") {
      return;
    }

    handled.current = true;

    if (!user) {
      setError("Google sent you back without a session, so sign-in could not be completed.");
      return;
    }

    // `replace` keeps the OAuth parameters out of the back-button history.
    router.history.replace(consumeOAuthDestination());
  }, [status, user, error, router]);

  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
        {!configured ? (
          <AuthUnconfiguredNotice />
        ) : error ? (
          <div className="space-y-4">
            <Alert variant="destructive">
              <ShieldAlert className="size-4" aria-hidden="true" />
              <AlertTitle>Sign-in didn't complete</AlertTitle>
              <AlertDescription>
                <p>{error}</p>
                <p className="mt-2">
                  Your account is unaffected. Go back to the sign-in page and try again.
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
              Just a moment while we connect the account you chose.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
