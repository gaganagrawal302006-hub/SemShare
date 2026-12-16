import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";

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
import { getSupabaseClient, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/supabase";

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
  const [collegeEmail, setCollegeEmail] = useState("");
  const [collegeCode, setCollegeCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationError, setVerificationError] = useState("");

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
                <h2 className="text-sm font-semibold text-foreground">College verification</h2>
                <Badge variant="outline" className="mt-3">
                  {profile?.collegeVerificationStatus === "verified" ? "College email verified" : profile?.collegeVerificationStatus === "pending" ? "Pending review" : profile?.collegeVerificationStatus === "expired" ? "Verification expired" : "Not verified"}
                </Badge>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Verify a college-issued email to qualify for college-specific rewards. Your
                  SemShare login email and session will not change. Verification expires after
                  one year or when you change your college.
                </p>
                {verificationError ? <Alert variant="destructive" className="mt-3"><AlertDescription>{verificationError}</AlertDescription></Alert> : null}
                {verificationMessage ? <Alert className="mt-3"><AlertDescription>{verificationMessage}</AlertDescription></Alert> : null}
                {profile?.collegeVerificationStatus === "verified" ? null : (
                  <form className="mt-4 space-y-3" onSubmit={async (event) => {
                    event.preventDefault();
                    setVerificationBusy(true); setVerificationError(""); setVerificationMessage("");
                    try {
                      const supabase = getSupabaseClient();
                      if (!supabase || !SUPABASE_URL || !SUPABASE_PUBLIC_KEY) throw new Error("SemShare authentication is not configured.");
                      if (!challengeId) {
                        const { data, error } = await supabase.functions.invoke("college-email-verification", { body: { action: "start", email: collegeEmail } });
                        if (error) throw error;
                        if (data?.error) throw new Error(data.error);
                        setChallengeId(data.challengeId);
                        setVerificationMessage("A one-time code has been sent to your college email. Check your inbox and spam folder.");
                      } else {
                        const temporary = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
                          auth: { storageKey: "semshare:college-email-verification", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
                        });
                        const { data: otpData, error: otpError } = await temporary.auth.verifyOtp({
                          email: collegeEmail.trim().toLowerCase(), token: collegeCode.trim(), type: "email"
                        });
                        if (otpError) throw otpError;
                        const accessToken = otpData.session?.access_token;
                        if (!accessToken) throw new Error("No verification session was returned. Request a new code.");
                        const { data, error } = await supabase.functions.invoke("college-email-verification", {
                          body: { action: "finish", challengeId, email: collegeEmail, collegeAccessToken: accessToken }
                        });
                        await temporary.auth.signOut();
                        if (error) throw error;
                        if (data?.error) throw new Error(data.error);
                        setChallengeId(""); setCollegeCode("");
                        setVerificationMessage("College email verified successfully. Your SemShare account remains signed in.");
                        window.location.reload();
                      }
                    } catch (err) {
                      setVerificationError(err instanceof Error ? err.message : "College verification failed.");
                    } finally { setVerificationBusy(false); }
                  }}>
                    <div className="space-y-1.5">
                      <Label htmlFor="college-email">College email address</Label>
                      <Input id="college-email" type="email" required value={collegeEmail} onChange={(event) => setCollegeEmail(event.target.value)} placeholder="you@college.edu" disabled={verificationBusy || Boolean(challengeId)} />
                    </div>
                    {challengeId ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="college-email-code">Email verification code</Label>
                        <Input id="college-email-code" inputMode="numeric" autoComplete="one-time-code" value={collegeCode} onChange={(event) => setCollegeCode(event.target.value)} placeholder="Enter code from your inbox" required maxLength={8} />
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" size="sm" disabled={verificationBusy || !collegeEmail.trim() || (Boolean(challengeId) && !collegeCode.trim())}>
                        {verificationBusy ? "Please wait…" : challengeId ? "Verify college email" : "Send verification code"}
                      </Button>
                      {challengeId ? <Button type="button" size="sm" variant="outline" onClick={() => { setChallengeId(""); setCollegeCode(""); setVerificationMessage(""); }}>Change email</Button> : null}
                    </div>
                  </form>
                )}
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  If your institution does not issue an approved student email domain, document
                  verification will need administrator review. Contact SemShare support to request
                  your college domain be checked and added.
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
