import { Link } from "@tanstack/react-router";
import { UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { AuthUnconfiguredNotice } from "@/components/auth-page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";

interface AccountPageProps {
  eyebrow: string;
  title: string;
  description?: string;
  /** Where the "Sign in" button returns to once the visitor authenticates. */
  signInRedirect: string;
  children: ReactNode;
}

/**
 * Shared chrome for signed-in account pages (dashboard, profile, settings).
 * It owns the page heading and the three states that would otherwise be
 * duplicated: auth not configured, still resolving the session, and signed out.
 * Content is only rendered for an authenticated user, so each page can assume a
 * session exists.
 */
export function AccountPage({
  eyebrow,
  title,
  description,
  signInRedirect,
  children,
}: AccountPageProps) {
  const { status, configured, user } = useAuth();

  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>
        <h1 className="font-display mt-1 text-3xl text-foreground sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}

        <div className="mt-6">
          {!configured ? (
            <AuthUnconfiguredNotice />
          ) : status === "loading" ? (
            <div className="space-y-3" role="status" aria-label="Loading your account">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : !user ? (
            <SignInPrompt redirectTo={signInRedirect} />
          ) : (
            children
          )}
        </div>
      </div>
    </section>
  );
}

function SignInPrompt({ redirectTo }: { redirectTo: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
      <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <UserRound className="size-5" aria-hidden="true" />
      </span>
      <h2 className="font-display mt-3 text-xl text-foreground">Sign in to continue</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        This area keeps your display name, college details and contributions. Sign in to see it.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/login" search={{ redirect: redirectTo }}>
            Sign in
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/signup">Create an account</Link>
        </Button>
      </div>
    </div>
  );
}
