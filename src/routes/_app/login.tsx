import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  AuthDivider,
  AuthPage,
  AuthUnconfiguredNotice,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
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
  const [fieldErrors, setFieldErrors] = useState({ email: "", password: "" });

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

    const nextErrors = { email: "", password: "" };
    if (!email.trim()) {
      nextErrors.email = "Enter the email address on your account.";
    }
    if (!password) {
      nextErrors.password = "Enter your password.";
    }
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const { error: signInError } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(describeAuthError(signInError));
        return;
      }

      router.history.push(destination);
    } catch (requestError) {
      console.error("[SemShare] Sign-in request failed.", requestError);
      setError("We couldn't reach the sign-in service. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPage
      heading="Your academic community starts here."
      intro="SemShare is a curriculum-aware resource library. Students discover and share notes, previous-year questions, assignments and practical material — filed by university, college, branch, semester and subject."
      formTitle="Welcome back"
      formDescription="Sign in to reach your dashboard, profile and contributions."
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

          <GoogleAuthButton destination={destination} onError={setError} />
          <AuthDivider />

          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((current) => ({ ...current, email: "" }));
                }
              }}
            />
            {fieldErrors.email ? (
              <p id="login-email-error" className="text-xs text-destructive">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="login-password">Password</Label>
              <Link
                to="/forgot-password"
                className="rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((current) => ({ ...current, password: "" }));
                }
              }}
            />
            {fieldErrors.password ? (
              <p id="login-password-error" className="text-xs text-destructive">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={submitting || status === "loading"}
          >
            <LogIn className="size-4" />
            {submitting ? "Signing in…" : "Sign in"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="font-medium text-primary hover:underline">
              Create one
            </Link>
          </p>
        </form>
      )}
    </AuthPage>
  );
}
