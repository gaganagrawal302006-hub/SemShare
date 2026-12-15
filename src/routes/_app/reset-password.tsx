import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { KeyRound, LinkIcon } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthPage, AuthUnconfiguredNotice, PasswordInput } from "@/components/auth-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
  const [fieldErrors, setFieldErrors] = useState({ password: "", confirmPassword: "" });
  const [done, setDone] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    const nextErrors = { password: "", confirmPassword: "" };
    if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Choose a password with at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = "Re-enter your new password to confirm it.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "The two passwords don't match.";
    }

    setFieldErrors(nextErrors);
    if (nextErrors.password || nextErrors.confirmPassword) {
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
      heading="Choose a new password."
      intro="Reset links arrive by email and can expire. Set a new password here and you will stay signed in."
      formTitle="Choose a new password"
      formDescription="Pick something you haven't used before. You'll stay signed in afterwards."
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
          <Button asChild size="lg" className="h-11 w-full">
            <Link to="/forgot-password">Request a new link</Link>
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Or{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              go back to sign in
            </Link>
          </p>
        </div>
      ) : done ? (
        <div className="space-y-4">
          <Alert>
            <AlertDescription>
              Your password has been updated. Taking you to your profile…
            </AlertDescription>
          </Alert>
          <Button asChild variant="outline" size="lg" className="h-11 w-full">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="reset-password">New password</Label>
            <PasswordInput
              id="reset-password"
              name="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "reset-password-error" : "reset-password-hint"
              }
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((current) => ({ ...current, password: "" }));
                }
              }}
            />
            {fieldErrors.password ? (
              <p id="reset-password-error" className="text-xs text-destructive">
                {fieldErrors.password}
              </p>
            ) : (
              <p id="reset-password-hint" className="text-xs text-muted-foreground">
                At least {MIN_PASSWORD_LENGTH} characters.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm">Confirm new password</Label>
            <PasswordInput
              id="reset-confirm"
              name="confirmPassword"
              autoComplete="new-password"
              required
              value={confirmPassword}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? "reset-confirm-error" : undefined}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((current) => ({ ...current, confirmPassword: "" }));
                }
              }}
            />
            {fieldErrors.confirmPassword ? (
              <p id="reset-confirm-error" className="text-xs text-destructive">
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="h-11 w-full" disabled={submitting}>
            <KeyRound className="size-4" />
            {submitting ? "Updating password…" : "Update password"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            <Link to="/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthPage>
  );
}
