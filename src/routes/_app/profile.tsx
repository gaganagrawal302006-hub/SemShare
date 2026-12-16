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
  const [documentType, setDocumentType] = useState("college_id");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [documentMessage, setDocumentMessage] = useState("");
  const [documentSubmission, setDocumentSubmission] = useState<{ status: string; rejection_reason: string | null } | null>(null);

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

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || !user?.id) return;
    let active = true;
    void client.from("college_document_submissions")
      .select("status,rejection_reason")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => { if (active) setDocumentSubmission(data ?? null); });
    return () => { active = false; };
  }, [user?.id]);

  const submitCollegeDocument = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDocumentBusy(true);
    setDocumentError("");
    setDocumentMessage("");
    let uploadedPath = "";
    try {
      const client = getSupabaseClient();
      if (!client || !user) throw new Error("Sign in to submit verification documents.");
      if (!academic.university.trim() || !academic.college.trim()) {
        throw new Error("Save your university and college in Academic details before submitting proof.");
      }
      if (!documentFile) throw new Error("Choose a PDF, JPG or PNG file.");
      if (!["application/pdf", "image/jpeg", "image/png"].includes(documentFile.type)) {
        throw new Error("Only PDF, JPG and PNG files are accepted.");
      }
      if (documentFile.size > 10 * 1024 * 1024) throw new Error("The document must be 10 MB or smaller.");
      const extension = documentFile.type === "application/pdf" ? "pdf" : documentFile.type === "image/png" ? "png" : "jpg";
      uploadedPath = user.id + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await client.storage
        .from("college-verification-documents")
        .upload(uploadedPath, documentFile, { contentType: documentFile.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data, error: insertError } = await client.from("college_document_submissions")
        .insert({ user_id: user.id, document_type: documentType, document_path: uploadedPath, status: "pending" })
        .select("status,rejection_reason")
        .single();
      if (insertError) {
        await client.storage.from("college-verification-documents").remove([uploadedPath]);
        uploadedPath = "";
        throw insertError;
      }
      setDocumentSubmission(data);
      setDocumentFile(null);
      setDocumentMessage("Your document was submitted securely. It is private and only accessible to authorised verification administrators.");
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "The document could not be submitted.");
    } finally {
      setDocumentBusy(false);
    }
  };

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
                <div className="mt-5 border-t pt-4">
                  <h3 className="text-sm font-semibold text-foreground">Or verify with a college document</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Use this when your college does not issue an approved student email address.
                    Upload a current college ID, admission letter, fee receipt or bonafide certificate.
                  </p>
                  {documentSubmission?.status === "pending" ? (
                    <Alert className="mt-3"><AlertDescription>Your document is awaiting administrator review.</AlertDescription></Alert>
                  ) : null}
                  {documentSubmission?.status === "rejected" ? (
                    <Alert variant="destructive" className="mt-3">
                      <AlertDescription>Previous document rejected: {documentSubmission.rejection_reason || "Please submit a clearer/current document."}</AlertDescription>
                    </Alert>
                  ) : null}
                  {documentError ? <Alert variant="destructive" className="mt-3"><AlertDescription>{documentError}</AlertDescription></Alert> : null}
                  {documentMessage ? <Alert className="mt-3"><AlertDescription>{documentMessage}</AlertDescription></Alert> : null}
                  {documentSubmission?.status !== "pending" && profile?.collegeVerificationStatus !== "verified" ? (
                    <form className="mt-3 space-y-3" onSubmit={(event) => void submitCollegeDocument(event)}>
                      <div className="space-y-1.5">
                        <Label htmlFor="college-document-type">Document type</Label>
                        <select id="college-document-type" value={documentType} onChange={(event) => setDocumentType(event.target.value)} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" disabled={documentBusy}>
                          <option value="college_id">Current college ID card</option>
                          <option value="admission_letter">Admission letter</option>
                          <option value="fee_receipt">Current semester fee receipt</option>
                          <option value="bonafide">Bonafide certificate</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="college-document-file">Proof document (PDF, JPG or PNG · max 10 MB)</Label>
                        <Input id="college-document-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)} disabled={documentBusy} />
                      </div>
                      <Button size="sm" type="submit" disabled={documentBusy || !documentFile}>
                        {documentBusy ? "Uploading securely…" : "Submit for verification"}
                      </Button>
                    </form>
                  ) : null}
                  <p className="mt-3 text-xs text-muted-foreground">
                    Your proof is stored in a private bucket, is not shown publicly and is deleted after an administrator makes a decision.
                    You may hide unrelated personal numbers before uploading.
                  </p>
                </div>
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
