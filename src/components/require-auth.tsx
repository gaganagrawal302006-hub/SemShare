import { useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

import { AuthUnconfiguredNotice } from "@/components/auth-page";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";

/**
 * Gate for every SemShare surface that needs a session. Signed-out visitors are
 * sent to /login, carrying the page they asked for so they land back on it once
 * they sign in.
 *
 * Redirecting is a one-shot effect rather than a `<Navigate>` element: the guard
 * can render several times before the navigation lands, and scheduling a
 * navigation on each of those renders would queue an unbounded number of them.
 *
 * The states before a decision is possible render honestly instead of guessing:
 * an unconfigured project explains itself, and the initial session lookup shows a
 * placeholder rather than bouncing a visitor who is in fact signed in.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, configured, user } = useAuth();
  const location = useLocation();
  const router = useRouter();
  const redirecting = useRef(false);

  const signedOut = configured && status === "ready" && !user;
  const path = location.pathname;
  const search = location.searchStr;

  useEffect(() => {
    if (!signedOut || redirecting.current) {
      return;
    }
    redirecting.current = true;
    void router.navigate({ to: "/login", search: { redirect: `${path}${search}` }, replace: true });
  }, [signedOut, path, search, router]);

  if (!configured) {
    return <AuthUnconfiguredNotice />;
  }

  if (status === "loading" || !user) {
    return (
      <div className="space-y-3" role="status" aria-label="Checking your session">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return <>{children}</>;
}
