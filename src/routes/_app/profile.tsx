import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AccountPage } from "@/components/account-page";
import { AcademicPathSelects, type AcademicSelection } from "@/components/academic-path-selects";
import { ProfileAvatarEditor } from "@/components/avatar-upload";
import { ResourceCard } from "@/components/resource-card";
import { VerificationBadge } from "@/components/verification-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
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
  const { user, profile, profileLoading, updateProfile, signOut } = useAuth();
  const { resources: ownResources } = useOwnResources(user?.id ?? null);

  const [displayName, setDisplayName] = useState("");
  const [academic, setAcademic] = useState<AcademicSelection>({
    university: "",
    college: "",
    course: "",
    branch: "",
    batch: "",
    semester: "",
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
    setAcademic({
      university: profile.academic.university,
      college: profile.academic.college,
      course: profile.academic.course,
      branch: profile.academic.branch,
      batch: profile.academic.batch,
      semester: profile.academic.semester,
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
        university_id: null,
        college_id: null,
        course_id: null,
        branch_id: null,
        batch_id: null,
        semester_id: null,
        university_name: academic.university.trim() || null,
        college_name: academic.college.trim() || null,
        course_name: academic.course.trim() || null,
        branch_name: academic.branch.trim() || null,
        batch_label: academic.batch.trim() || null,
        semester_label: academic.semester.trim() || null,
      });
      setSaved(true);
    } catch (saveError) {
      setError(describeAuthError(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccountPage
      eyebrow="Profile"
      title="Your profile"
      description="Keep your display name, photo and college details up to date so the right resources reach you."
    >
      {profileLoading && !profile ? (
        <div className="space-y-3" role="status" aria-label="Loading your profile">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/settings">Account settings</Link>
            </Button>
          </div>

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

              <div className="space-y-2">
                <ProfileAvatarEditor />
                <p className="truncate text-xs text-muted-foreground">Signed in as {user?.email}</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Display name</Label>
                <Input
                  id="profile-name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={80}
                />
              </div>

              <div className="space-y-3 border-t border-border pt-5">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Academic details</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    This path decides which resources are meant for you. Options come from the
                    shared academic catalogue.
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
                <VerificationBadge status={profile?.verificationStatus} className="mt-3" />
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Confirming your email proves you own the address — it does not make you a verified
                  college student. Student verification is a separate review, so a confirmed account
                  still shows as unverified until the college details are checked. You can't change
                  this yourself.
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
        </>
      )}
    </AccountPage>
  );
}
