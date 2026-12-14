import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AuthPage, AuthUnconfiguredNotice } from "@/components/auth-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";
import { getSupabaseClient } from "@/lib/supabase";

// Only same-origin paths are accepted, so a crafted ?redirect= cannot bounce a
// freshly signed-in user to another site.
function sanitizeRedirect(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "";
  }
  return trimmed;
}

export const Route = createFileRoute("/_app/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = sanitizeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in — SemShare" },
      { name: "description", content: "Sign in to SemShare to share and manage resources." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { status, configured, user } = useAuth();
  const router = useRouter();
  const { redirect } = Route.useSearch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const destination = redirect || "/profile";

  // Someone who already has a session does not need the form.
  useEffect(() => {
    if (status === "ready" && user) {
      router.history.push(destination);
    }
  }, [status, user, router, destination]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    setSubmitting(true);
    setError("");

    const { error: signInError } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(describeAuthError(signInError));
      setSubmitting(false);
      return;
    }

    router.history.push(destination);
    setSubmitting(false);
  };

  return (
    <AuthPage
      title="Sign in"
      description="Use the email and password you signed up with to reach your SemShare account."
    >
      {!configured ? (
        <AuthUnconfiguredNotice />
      ) : (
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="login-password">Password</Label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting || status === "loading"}>
            <LogIn className="size-4" />
            {submitting ? "Signing in…" : "Sign in"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            New to SemShare?{" "}
            <Link to="/signup" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </form>
      )}

      <p className="mt-4 text-center text-xs text-muted-foreground">
        <Link to="/browse" search={DEFAULT_BROWSE_SEARCH} className="hover:text-primary">
          Continue browsing without an account
        </Link>
      </p>
    </AuthPage>
  );
}
