import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { MailCheck, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthPage, AuthUnconfiguredNotice } from "@/components/auth-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
import { getSupabaseClient } from "@/lib/supabase";

export const Route = createFileRoute("/_app/signup")({
  head: () => ({
    meta: [
      { title: "Create an account — SemShare" },
      {
        name: "description",
        content: "Create a SemShare account to share notes, papers and practical material.",
      },
    ],
  }),
  component: SignupPage,
});

const MIN_PASSWORD_LENGTH = 6;

function SignupPage() {
  const { configured } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    const trimmedEmail = email.trim();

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

    const trimmedName = displayName.trim();

    const { data, error: signUpError } = await client.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        ...(trimmedName ? { data: { display_name: trimmedName } } : {}),
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (signUpError) {
      setError(describeAuthError(signUpError));
      setSubmitting(false);
      return;
    }

    // With email confirmation on, Supabase returns a user with no identities
    // for an address that is already registered. Surface that instead of a
    // misleading "check your email".
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setError("An account with this email already exists. Try signing in instead.");
      setSubmitting(false);
      return;
    }

    if (data.session) {
      router.history.push("/profile");
      setSubmitting(false);
      return;
    }

    setAwaitingConfirmation(true);
    setSubmitting(false);
  };

  return (
    <AuthPage
      title="Create an account"
      description="Register with your email address, then add your college details to your profile."
    >
      {!configured ? (
        <AuthUnconfiguredNotice />
      ) : awaitingConfirmation ? (
        <div className="space-y-4">
          <Alert>
            <MailCheck className="size-4" aria-hidden="true" />
            <AlertDescription>
              Check <span className="font-medium text-foreground">{email.trim()}</span> for a
              confirmation link. Your account is created, but you need to confirm your email before
              signing in.
            </AlertDescription>
          </Alert>
          <Button asChild variant="outline" className="w-full">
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
            <Label htmlFor="signup-name">Display name</Label>
            <Input
              id="signup-name"
              name="name"
              autoComplete="name"
              placeholder="How other students will see you"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Optional — you can change this later on your profile.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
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
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <Input
              id="signup-confirm"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            <UserPlus className="size-4" />
            {submitting ? "Creating account…" : "Create account"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthPage>
  );
}
