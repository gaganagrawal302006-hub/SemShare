import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { KeyRound, LogOut, Mail, ShieldAlert, Trash2, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AccountPage } from "@/components/account-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
import { useOwnResources } from "@/lib/resource-queries";
import { getSupabaseClient } from "@/lib/supabase";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Account settings — SemShare" },
      {
        name: "description",
        content: "Manage your SemShare email, password and account, including deletion options.",
      },
    ],
  }),
  component: SettingsPage,
});

const DELETE_PHRASE = "DELETE";

function SettingsPage() {
  const { user } = useAuth();
  const ownResources = useOwnResources(user?.id ?? null);

  return (
    <AccountPage
      eyebrow="Settings"
      title="Account settings"
      description="Manage the email and password on your account, jump to your profile, or sign out."
      signInRedirect="/settings"
    >
      <div className="max-w-3xl space-y-6">
        <EmailCard email={user?.email ?? ""} />
        <PasswordCard email={user?.email ?? ""} />
        <ShortcutsCard />
        <SignOutCard />
        <DangerZone contributionCount={ownResources.length} email={user?.email ?? ""} />
      </div>
    </AccountPage>
  );
}

function EmailCard({ email }: { email: string }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Mail className="size-4 text-muted-foreground" />
        Account email
      </h2>
      <p className="mt-3 text-sm text-foreground">{email || "No email on file"}</p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Your email is used to sign in and to send password reset links. It is never shown on your
        public profile. Changing it isn't available in the app yet.
      </p>
    </section>
  );
}

function PasswordCard({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  const onSendReset = async () => {
    const client = getSupabaseClient();
    if (!client || !email) {
      setState("error");
      setMessage("No email is available for this account.");
      return;
    }

    setState("sending");
    setMessage("");

    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setState("error");
      setMessage(describeAuthError(error));
      return;
    }

    setState("sent");
    setMessage(`We sent a password reset link to ${email}.`);
  };

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <KeyRound className="size-4 text-muted-foreground" />
        Password
      </h2>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Send yourself a secure link to set a new password. You'll follow it by email and choose a
        new password on the reset page.
      </p>

      {state === "sent" ? (
        <Alert className="mt-3">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
      {state === "error" ? (
        <Alert variant="destructive" className="mt-3">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="button"
        variant="outline"
        className="mt-3"
        onClick={() => void onSendReset()}
        disabled={state === "sending"}
      >
        <KeyRound className="size-4" />
        {state === "sending" ? "Sending…" : "Send password reset link"}
      </Button>
    </section>
  );
}

function ShortcutsCard() {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-foreground">Profile & account</h2>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button asChild variant="outline" className="justify-start">
          <Link to="/profile">
            <UserRound className="size-4" />
            Edit profile
          </Link>
        </Button>
        <Button asChild variant="outline" className="justify-start">
          <Link to="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    </section>
  );
}

function SignOutCard() {
  const { signOut } = useAuth();
  const router = useRouter();

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-foreground">Sign out</h2>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        End this session on this device. You can sign back in at any time.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        onClick={() => {
          void signOut().then(() => router.history.push("/"));
        }}
      >
        <LogOut className="size-4" />
        Sign out
      </Button>
    </section>
  );
}

function DangerZone({ contributionCount, email }: { contributionCount: number; email: string }) {
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "verified" | "error">("idle");
  const [message, setMessage] = useState("");

  const canVerify = confirmText === DELETE_PHRASE && password.length > 0 && state !== "checking";

  const onVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client || !email) {
      setState("error");
      setMessage("No email is available for this account.");
      return;
    }

    setState("checking");
    setMessage("");

    const { error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      setState("error");
      setMessage(describeAuthError(error));
      return;
    }

    // Never keep the password in memory once it has served its purpose.
    setPassword("");
    setState("verified");
  };

  const contributionSentence =
    contributionCount === 1
      ? "the 1 resource you contributed"
      : `the ${contributionCount} resources you contributed`;

  return (
    <section className="rounded-xl border border-destructive/40 bg-card p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
        <ShieldAlert className="size-4" />
        Danger zone
      </h2>

      <Alert variant="destructive" className="mt-3">
        <ShieldAlert className="size-4" />
        <AlertTitle>Deleting your account is permanent</AlertTitle>
        <AlertDescription>
          It removes your profile, your college and semester details, and {contributionSentence},
          along with any associated data. This cannot be undone.
        </AlertDescription>
      </Alert>

      {state === "verified" ? (
        <div className="mt-4 space-y-3">
          <Alert>
            <AlertDescription>Identity confirmed for {email}.</AlertDescription>
          </Alert>
          <div className="rounded-lg border border-dashed border-destructive/40 bg-destructive/5 p-4 text-sm leading-relaxed text-foreground">
            Account deletion is not available yet. It requires a secure, server-side operation that
            uses a Supabase service key — which must never run in the browser. Until that operation
            is implemented and tested against the restored backend, this action stays switched off.
            Nothing was deleted.
          </div>
          <Button type="button" variant="destructive" disabled>
            <Trash2 className="size-4" />
            Delete account permanently (unavailable)
          </Button>
        </div>
      ) : (
        <form className="mt-4 space-y-4" onSubmit={(event) => void onVerify(event)}>
          <p className="text-xs leading-relaxed text-muted-foreground">
            To continue, confirm you want to delete this account and re-enter your password. This
            verifies it's really you.
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="delete-confirm">
              Type <span className="font-mono font-semibold">{DELETE_PHRASE}</span> to confirm
            </Label>
            <Input
              id="delete-confirm"
              value={confirmText}
              onChange={(event) => setConfirmText(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder={DELETE_PHRASE}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="delete-password">Re-enter your password</Label>
            <Input
              id="delete-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </div>

          {state === "error" ? (
            <Alert variant="destructive">
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" variant="destructive" disabled={!canVerify}>
            <Trash2 className="size-4" />
            {state === "checking" ? "Checking…" : "Verify identity & continue"}
          </Button>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Deletion itself remains unavailable until a secure server-side operation is in place, so
            this step only verifies your identity.
          </p>
        </form>
      )}
    </section>
  );
}
