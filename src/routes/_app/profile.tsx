import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, LogOut, Save, ShieldAlert, ShieldQuestion, UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { AcademicPathSelects, type AcademicSelection } from "@/components/academic-path-selects";
import { AuthUnconfiguredNotice } from "@/components/auth-page";
import { ResourceCard } from "@/components/resource-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth, VERIFICATION_LABELS, type AppProfile } from "@/lib/auth-context";
import { useOwnResources } from "@/lib/resource-queries";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — SemShare" },
      {
        name: "description",
        content: "Manage your SemShare display name, college details and contributions.",
      },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { status, configured, user, profile, profileLoading, updateProfile, signOut } = useAuth();
  const ownResources = useOwnResources(user?.id ?? null);

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [academic, setAcademic] = useState<AcademicSelection>({
    universityId: "",
    collegeId: "",
    courseId: "",
    branchId: "",
    batchId: "",
    semesterId: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Fill the form whenever the profile row (re)loads.
  useEffect(() => {
    if (!profile) {
      return;
    }
    setDisplayName(profile.displayName);
    setAvatarUrl(profile.avatarUrl ?? "");
    setAcademic({
      universityId: profile.universityId ?? "",
      collegeId: profile.collegeId ?? "",
      courseId: profile.courseId ?? "",
      branchId: profile.branchId ?? "",
      batchId: profile.batchId ?? "",
      semesterId: profile.semesterId ?? "",
    });
  }, [profile]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);

    try {
      await updateProfile({
        display_name: displayName.trim() || "New member",
        avatar_url: avatarUrl.trim() || null,
        university_id: academic.universityId || null,
        college_id: academic.collegeId || null,
        course_id: academic.courseId || null,
        branch_id: academic.branchId || null,
        batch_id: academic.batchId || null,
        semester_id: academic.semesterId || null,
      });
      setSaved(true);
    } catch (saveError) {
      setError(describeAuthError(saveError));
    } finally {
      setSaving(false);
    }
  };

  if (!configured) {
    return (
      <PageShell>
        <AuthUnconfiguredNotice />
        <p className="mt-4 text-sm text-muted-foreground">
          Once a Supabase project is connected you can register, sign in and keep your college
          details here.
        </p>
      </PageShell>
    );
  }

  if (status === "loading" || (user && profileLoading && !profile)) {
    return (
      <PageShell>
        <div className="space-y-3" role="status" aria-label="Loading your profile">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <h2 className="font-display mt-3 text-xl text-foreground">Sign in to see your profile</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Your profile keeps your display name and college details, and lists the resources you
            contribute.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link to="/login" search={{ redirect: "/profile" }}>
                Sign in
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/signup">Create an account</Link>
            </Button>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form
          className="space-y-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6"
          onSubmit={onSubmit}
        >
          <div>
            <h2 className="text-sm font-semibold text-foreground">Account</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Your email is only shown to you. It is never part of your public profile.
            </p>
          </div>

          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {saved ? (
            <Alert>
              <AlertDescription>Profile saved.</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-center gap-3">
            <Avatar className="size-12">
              {avatarUrl.trim() ? <AvatarImage src={avatarUrl.trim()} alt="" /> : null}
              <AvatarFallback className="text-sm font-semibold uppercase">
                {(displayName.trim() || "?").slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {displayName.trim() || "Your name"}
              </p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Display name</Label>
              <Input
                id="profile-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-avatar">Profile photo URL</Label>
              <Input
                id="profile-avatar"
                type="url"
                placeholder="https://…"
                value={avatarUrl}
                onChange={(event) => setAvatarUrl(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Academic details</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                This path decides which resources are meant for you. Options come from the shared
                academic catalogue.
              </p>
            </div>
            <AcademicPathSelects value={academic} onChange={setAcademic} disabled={saving} />
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-5">
            <Button type="submit" disabled={saving}>
              <Save className="size-4" />
              {saving ? "Saving…" : "Save changes"}
            </Button>
            <Button type="button" variant="outline" onClick={() => void signOut()}>
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-foreground">Student verification</h2>
            <VerificationBadge profile={profile} />
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Confirming your email proves you own the address — it does not make you a verified
              college student. Student verification is a separate review, so a confirmed account
              still shows as unverified until the college details are checked.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Your contributions</h2>
              <Badge variant="outline" className="font-medium text-muted-foreground">
                {ownResources.length}
              </Badge>
            </div>
            {ownResources.length === 0 ? (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                You haven't contributed a resource yet. Drafts, items under review and published
                entries all appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {ownResources.map((resource) => (
                  <li key={resource.id}>
                    <ResourceCard resource={resource} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function VerificationBadge({ profile }: { profile: AppProfile | null }) {
  const status = profile?.verificationStatus ?? "unverified";
  const label = VERIFICATION_LABELS[status];

  if (status === "verified") {
    return (
      <Badge className="mt-3 gap-1 bg-primary/10 text-primary" variant="outline">
        <BadgeCheck className="size-3.5" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  if (status === "pending") {
    return (
      <Badge className="mt-3 gap-1 bg-secondary text-secondary-foreground" variant="outline">
        <ShieldQuestion className="size-3.5" aria-hidden="true" />
        {label}
      </Badge>
    );
  }

  return (
    <Badge className="mt-3 gap-1 text-muted-foreground" variant="outline">
      <ShieldAlert className="size-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Profile</p>
        <h1 className="font-display mt-1 text-3xl text-foreground sm:text-4xl">Your profile</h1>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
