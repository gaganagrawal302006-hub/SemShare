import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { KeyRound, LinkIcon } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthPage, AuthUnconfiguredNotice } from "@/components/auth-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
import { getSupabaseClient } from "@/lib/supabase";

export const Route = createFileRoute("/_app/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — SemShare" },
      { name: "description", content: "Set a new password for your SemShare account." },
    ],
  }),
  component: ResetPasswordPage,
});

const MIN_PASSWORD_LENGTH = 6;

function ResetPasswordPage() {
  const { status, configured, user } = useAuth();
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Choose a password with at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords don't match.");
      return;
    }

    setSubmitting(true);
    setError("");

    const { error: updateError } = await client.auth.updateUser({ password });
    setSubmitting(false);

    if (updateError) {
      setError(describeAuthError(updateError));
      return;
    }

    setDone(true);
    router.history.push("/profile");
  };

  return (
    <AuthPage
      title="Choose a new password"
      description="Set a new password for your account. You'll stay signed in afterwards."
    >
      {!configured ? (
        <AuthUnconfiguredNotice />
      ) : status === "loading" ? (
        <p className="text-sm text-muted-foreground" role="status">
          Checking your reset link…
        </p>
      ) : !user ? (
        <div className="space-y-4">
          <Alert variant="destructive">
            <LinkIcon className="size-4" aria-hidden="true" />
            <AlertDescription>
              This reset link is invalid or has expired. Request a fresh link and try again.
            </AlertDescription>
          </Alert>
          <Button asChild className="w-full">
            <Link to="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      ) : done ? (
        <Alert>
          <AlertDescription>
            Your password has been updated. Taking you to your profile…
          </AlertDescription>
        </Alert>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="reset-password">New password</Label>
            <Input
              id="reset-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              At least {MIN_PASSWORD_LENGTH} characters.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm">Confirm new password</Label>
            <Input
              id="reset-confirm"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            <KeyRound className="size-4" />
            {submitting ? "Updating password…" : "Update password"}
          </Button>
        </form>
      )}
    </AuthPage>
  );
}
