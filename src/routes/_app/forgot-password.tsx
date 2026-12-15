import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthPage, AuthUnconfiguredNotice } from "@/components/auth-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
import { getSupabaseClient } from "@/lib/supabase";

export const Route = createFileRoute("/_app/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — SemShare" },
      { name: "description", content: "Request a password reset link for your SemShare account." },
    ],
  }),
  component: ForgotPasswordPage,
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotPasswordPage() {
  const { configured } = useAuth();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [sent, setSent] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Enter the email address on your account.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError("Enter a valid email address, like you@college.edu.");
      return;
    }
    setEmailError("");

    setSubmitting(true);
    setError("");

    const { error: resetError } = await client.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setSubmitting(false);

    if (resetError) {
      setError(describeAuthError(resetError));
      return;
    }

    // Deliberately the same confirmation whether or not the address exists, so
    // the form cannot be used to discover which emails have accounts.
    setSent(true);
  };

  return (
    <AuthPage
      heading="Forgot your password?"
      intro="Passwords are the only way into a SemShare account today. We will email you a one-time link so you can choose a new one."
      formTitle="Send a reset link"
      formDescription="Enter the email address on your account and we'll email you a link to choose a new password."
    >
      {!configured ? (
        <AuthUnconfiguredNotice />
      ) : sent ? (
        <div className="space-y-4">
          <Alert>
            <MailCheck className="size-4" aria-hidden="true" />
            <AlertDescription>
              If an account exists for{" "}
              <span className="font-medium text-foreground">{email.trim()}</span>, a password reset
              link is on its way. Check your inbox and spam folder.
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
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "forgot-email-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) {
                  setEmailError("");
                }
              }}
            />
            {emailError ? (
              <p id="forgot-email-error" className="text-xs text-destructive">
                {emailError}
              </p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="h-11 w-full" disabled={submitting}>
            <Send className="size-4" />
            {submitting ? "Sending link…" : "Send reset link"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Remembered it?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthPage>
  );
}
