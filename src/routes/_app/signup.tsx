import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { MailCheck, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";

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
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_ERRORS = { email: "", password: "", confirmPassword: "" };

function SignupPage() {
  const { configured } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    const trimmedEmail = email.trim();
    const nextErrors = { ...EMPTY_ERRORS };

    if (!trimmedEmail) {
      nextErrors.email = "Enter your email address.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address, like you@college.edu.";
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Choose a password with at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Re-enter your password to confirm it.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "The two passwords don't match.";
    }

    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password || nextErrors.confirmPassword) {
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
      heading="Join SemShare. Learn together, share knowledge."
      intro="Create an account to collect the notes, previous-year questions, assignments and practical material that helped you — and pass them on to the next batch."
      formTitle="Create your account"
      formDescription="Just your name, email and a password. Add your college details later from your profile."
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

          <GoogleAuthButton destination="/dashboard" onError={setError} />
          <AuthDivider />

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
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((current) => ({ ...current, email: "" }));
                }
              }}
            />
            {fieldErrors.email ? (
              <p id="signup-email-error" className="text-xs text-destructive">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <PasswordInput
              id="signup-password"
              name="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "signup-password-error" : "signup-password-hint"
              }
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((current) => ({ ...current, password: "" }));
                }
              }}
            />
            {fieldErrors.password ? (
              <p id="signup-password-error" className="text-xs text-destructive">
                {fieldErrors.password}
              </p>
            ) : (
              <p id="signup-password-hint" className="text-xs text-muted-foreground">
                At least {MIN_PASSWORD_LENGTH} characters.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <PasswordInput
              id="signup-confirm"
              name="confirmPassword"
              autoComplete="new-password"
              required
              value={confirmPassword}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? "signup-confirm-error" : undefined}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((current) => ({ ...current, confirmPassword: "" }));
                }
              }}
            />
            {fieldErrors.confirmPassword ? (
              <p id="signup-confirm-error" className="text-xs text-destructive">
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="h-11 w-full" disabled={submitting}>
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
