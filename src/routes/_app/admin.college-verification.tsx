import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { AccountPage } from "@/components/account-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getSupabaseClient } from "@/lib/supabase";

type VerificationRequest = {
  id: string;
  user_id: string;
  document_type: string;
  note: string | null;
  created_at: string;
  documentUrl: string | null;
  profile: {
    display_name: string;
    university_name: string | null;
    college_name: string | null;
    course_name: string | null;
    branch_name: string | null;
    batch_label: string | null;
    semester_label: string | null;
  } | null;
};

export const Route = createFileRoute("/_app/admin/college-verification")({
  head: () => ({ meta: [{ title: "College verification queue — SemShare" }] }),
  component: CollegeVerificationAdminPage,
});

function CollegeVerificationAdminPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [queue, setQueue] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const loadQueue = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    const { data, error: invokeError } = await client.functions.invoke("college-verification-admin", {
      body: { action: "list" },
    });
    if (invokeError) {
      const status = (invokeError as { context?: { status?: number } }).context?.status;
      if (status === 403) {
        setAllowed(false);
        return;
      }
      throw invokeError;
    }
    if (data?.error) throw new Error(data.error);
    setAllowed(true);
    setQueue((data.queue ?? []) as VerificationRequest[]);
  }, []);

  useEffect(() => {
    let active = true;
    void loadQueue().catch((err) => {
      if (active) setError(err instanceof Error ? err.message : "Could not load verification queue.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadQueue]);

  const review = async (item: VerificationRequest, decision: "approved" | "rejected") => {
    const client = getSupabaseClient();
    if (!client) return;
    if (decision === "rejected" && !reasons[item.id]?.trim()) {
      setError("Add a reason before rejecting the document.");
      return;
    }
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      const { data, error: invokeError } = await client.functions.invoke("college-verification-admin", {
        body: {
          action: "review",
          submissionId: item.id,
          decision,
          reason: reasons[item.id] ?? "",
        },
      });
      if (invokeError) throw invokeError;
      if (data?.error) throw new Error(data.error);
      setNotice(data.documentDeleted
        ? (decision === "approved"
            ? "Student approved. The private verification document was deleted."
            : "Submission rejected. The private verification document was deleted.")
        : (decision === "approved"
            ? "Student approved, but the document could not be deleted automatically. Please remove it from private storage after this review."
            : "Submission rejected, but the document could not be deleted automatically. Please remove it from private storage after this review."));
      setReasons((current) => ({ ...current, [item.id]: "" }));
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The review action failed.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <AccountPage eyebrow="Administration" title="College verification queue" description="Review private proof-of-enrolment submissions. Approval verifies the student's selected college for one year.">
      <div className="mb-4"><Button asChild variant="outline" size="sm"><Link to="/dashboard">Back to dashboard</Link></Button></div>
      {error ? <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert> : null}
      {notice ? <Alert className="mb-4"><AlertDescription>{notice}</AlertDescription></Alert> : null}
      {allowed === false ? (
        <Alert variant="destructive"><AlertDescription>Administrator access is required to view student verification documents.</AlertDescription></Alert>
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Loading private submissions…</p>
      ) : queue.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <h2 className="font-semibold">No pending verification requests</h2>
          <p className="mt-1 text-sm text-muted-foreground">New student document submissions will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => (
            <article key={item.id} className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{item.profile?.display_name ?? "Student"}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{item.profile?.university_name} · {item.profile?.college_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[item.profile?.course_name, item.profile?.branch_name, item.profile?.batch_label, item.profile?.semester_label].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">Document: {item.document_type.replaceAll("_", " ")} · Submitted {new Date(item.created_at).toLocaleString()}</p>
                </div>
                {item.documentUrl ? (
                  <Button asChild size="sm" variant="outline"><a href={item.documentUrl} target="_blank" rel="noopener noreferrer">Open private document</a></Button>
                ) : <span className="text-xs text-destructive">Document preview unavailable</span>}
              </div>
              <div className="mt-4 space-y-2">
                <label className="block text-xs font-medium text-muted-foreground" htmlFor={"reason-" + item.id}>Rejection reason (required only when rejecting)</label>
                <Textarea id={"reason-" + item.id} rows={2} value={reasons[item.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="For example: document is unreadable or not current." />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={busyId === item.id || !item.documentUrl} onClick={() => void review(item, "approved")}>{busyId === item.id ? "Saving…" : "Approve student"}</Button>
                  <Button size="sm" variant="destructive" disabled={busyId === item.id || !reasons[item.id]?.trim()} onClick={() => void review(item, "rejected")}>Reject submission</Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </AccountPage>
  );
}
