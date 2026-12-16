import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Eye,
  Loader2,
  Settings,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AccountPage } from "@/components/account-page";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { VerificationBadge } from "@/components/verification-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth, type AppProfile } from "@/lib/auth-context";
import {
  formatFileSize,
  RESOURCE_STATUSES,
  type Resource,
  type ResourceStatus,
} from "@/lib/resource-data";
import {
  useDeleteResource,
  useOwnResources,
  useUpdateResourceStatus,
} from "@/lib/resource-queries";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";
import { useContributorLeaderboards } from "@/lib/leaderboard-service";
import { getSupabaseClient } from "@/lib/supabase";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SemShare" },
      {
        name: "description",
        content: "Your SemShare account, academic path and uploaded resources in one place.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user, profile, profileLoading } = useAuth();
  const {
    resources: ownResources,
    isPending,
    isError,
    error,
    refetch,
  } = useOwnResources(user?.id ?? null);

  // Only ever counts the signed-in user's own resources; nothing is inferred.
  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(RESOURCE_STATUSES.map((status) => [status, 0])) as Record<
      ResourceStatus,
      number
    >;
    for (const resource of ownResources) {
      counts[resource.status] += 1;
    }
    return counts;
  }, [ownResources]);

  const displayName = profile?.displayName ?? user?.email ?? "there";

  return (
    <AccountPage
      eyebrow="Dashboard"
      title="Welcome back"
      description="A snapshot of your account, academic path and uploaded resources."
    >
      {profileLoading && !profile ? (
        <div className="space-y-3" role="status" aria-label="Loading your dashboard">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <ProfileSummary displayName={displayName} email={user?.email ?? ""} profile={profile} />
            <AcademicInfo profile={profile} />
            <ContributorRecognition />
            <MyUploads
              resources={ownResources}
              isPending={isPending}
              isError={isError}
              error={error}
              refetch={refetch}
            />
          </div>

          <div className="space-y-6">
            <ContributionSummary counts={statusCounts} total={ownResources.length} />
            <AdminDashboardLink />
            <QuickLinks />
          </div>
        </div>
      )}

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        This page shows only your own account data.
      </p>
    </AccountPage>
  );
}


function ContributorRecognition() {
  const { rankings, error, loading } = useContributorLeaderboards();

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Contributor recognition</h2>
        <Badge variant="outline">Two rankings</Badge>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Overall Ranking uses total helpful votes. College-wise Ranking compares participation within your verified college, branch and semester cohort.
      </p>
      {error ? <Alert variant="destructive" className="mt-3"><AlertDescription>{error}</AlertDescription></Alert> : null}
      {loading ? <p className="mt-3 text-xs text-muted-foreground">Loading rankings…</p> : null}
      {!loading && !error && rankings ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Overall Ranking</h3>
            {rankings.overall.length ? (
              <ol className="mt-2 space-y-2">
                {rankings.overall.slice(0, 3).map((row, index) => (
                  <li key={row.contributor_id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate"><span className="mr-1 text-muted-foreground">{index + 1}.</span>{row.display_name}</span>
                    <Badge variant="outline">{row.helpful_votes} votes</Badge>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-2 text-xs text-muted-foreground">No published contributors yet.</p>}
          </div>
          <div className="border-t pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">College-wise Ranking</h3>
            {rankings.viewerCollegeVerified ? (
              rankings.college.length ? (
                <ol className="mt-2 space-y-2">
                  {rankings.college.slice(0, 3).map((row, index) => (
                    <li key={row.contributor_id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate"><span className="mr-1 text-muted-foreground">{index + 1}.</span>{row.display_name}</span>
                      <Badge variant="outline">{row.participation_rate.toFixed(2)}%</Badge>
                    </li>
                  ))}
                </ol>
              ) : <p className="mt-2 text-xs text-muted-foreground">No published contributors in your verified cohort yet.</p>
            ) : <p className="mt-2 text-xs text-muted-foreground">Verify your college to view this ranking.</p>}
          </div>
        </div>
      ) : null}
    </section>
  );
}
function AdminDashboardLink() {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    let active = true;
    void client.functions.invoke("college-verification-admin", { body: { action: "check" } })
      .then(({ data, error }) => { if (active && !error && data?.isAdmin) setIsAdmin(true); });
    return () => { active = false; };
  }, []);
  if (!isAdmin) return null;
  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold text-foreground">Administration</h2>
      <p className="mt-1 text-xs text-muted-foreground">Review private student verification documents.</p>
      <Button asChild size="sm" className="mt-3"><Link to="/admin/college-verification">Open verification queue</Link></Button>
    </section>
  );
}

function ProfileSummary({
  displayName,
  email,
  profile,
}: {
  displayName: string;
  email: string;
  profile: AppProfile | null;
}) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start gap-4">
        <Avatar className="size-14">
          {profile?.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt="" /> : null}
          <AvatarFallback className="text-lg font-semibold uppercase">
            {displayName.slice(0, 1)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <h2 className="font-display truncate text-2xl text-foreground">
            Welcome back, {displayName}
          </h2>
          {email ? <p className="mt-1 truncate text-sm text-muted-foreground">{email}</p> : null}
          <VerificationBadge status={profile?.verificationStatus} className="mt-2" />
        </div>

        <Button asChild variant="outline" size="sm">
          <Link to="/profile">
            <UserRound className="size-4" />
            Edit profile
          </Link>
        </Button>
      </div>
    </section>
  );
}

function AcademicInfo({ profile }: { profile: AppProfile | null }) {
  const academic = profile?.academic;
  const fields = [
    { label: "University", value: academic?.university },
    { label: "College", value: academic?.college },
    { label: "Course", value: academic?.course },
    { label: "Branch", value: academic?.branch },
    { label: "Admission batch", value: academic?.batch },
    { label: "Current semester", value: academic?.semester },
  ];
  const hasAnyAcademicValue = fields.some((field) => field.value);

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-foreground">Academic information</h2>
      <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{field.label}</dt>
            <dd
              className={`truncate text-sm ${field.value ? "text-foreground" : "text-muted-foreground"}`}
            >
              {field.value || "Not set"}
            </dd>
          </div>
        ))}
      </dl>
      {!hasAnyAcademicValue ? (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Add your college path from your{" "}
          <Link
            to="/profile"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            profile
          </Link>{" "}
          so SemShare can surface the right resources.
        </p>
      ) : null}
    </section>
  );
}

function MyUploads({
  resources,
  isPending,
  isError,
  error,
  refetch,
}: {
  resources: Resource[];
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">My uploads</h2>
        <Button asChild size="sm">
          <Link to="/upload">
            <Upload className="size-4" />
            Upload
          </Link>
        </Button>
      </div>

      {isError ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>
            {error?.message ?? "Your uploads could not be loaded."}{" "}
            <button
              type="button"
              onClick={refetch}
              className="cursor-pointer font-medium underline underline-offset-4"
            >
              Try again
            </button>
          </AlertDescription>
        </Alert>
      ) : isPending ? (
        <div className="mt-4 space-y-3" role="status" aria-label="Loading your uploads">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : resources.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border p-6 text-center">
          <p className="text-sm font-medium text-foreground">Nothing uploaded yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Upload your notes, previous-year papers or assignments as PDFs. You can publish them
            once they are in your account.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link to="/upload">Upload your first resource</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {resources.map((resource) => (
            <li key={resource.id}>
              <OwnResourceRow resource={resource} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OwnResourceRow({ resource }: { resource: Resource }) {
  const statusMutation = useUpdateResourceStatus();
  const deleteMutation = useDeleteResource();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [statusToConfirm, setStatusToConfirm] = useState<ResourceStatus | null>(null);
  const [statusSuccess, setStatusSuccess] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const changeStatus = async (status: ResourceStatus) => {
    setError("");
    setNotice("");
    try {
      await statusMutation.mutateAsync({ id: resource.id, status });
      setNotice("");
      setStatusSuccess(
        status === "Published"
          ? "Published successfully — your resource is now visible in the library."
          : "Unpublished successfully — your resource is no longer visible in Browse.",
      );
    } catch (statusError) {
      setStatusToConfirm(null);
      setError(statusError instanceof Error ? statusError.message : "The status could not change.");
    }
  };

  const remove = async () => {
    setError("");
    try {
      const result = await deleteMutation.mutateAsync({
        id: resource.id,
        storagePath: resource.storagePath,
      });
      if (result.storageCleanupFailed) {
        setError("The record was deleted, but its file could not be removed from storage.");
      }
    } catch (deleteError) {
      setConfirmingDelete(false);
      setError(
        deleteError instanceof Error ? deleteError.message : "Could not delete this upload.",
      );
    }
  };

  const sizeLabel = formatFileSize(resource.sizeBytes);

  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <ResourceTypeIcon type={resource.type} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/resource/$id"
              params={{ id: resource.id }}
              className="truncate text-sm font-semibold text-foreground underline-offset-4 hover:underline"
            >
              {resource.title}
            </Link>
            <Badge
              variant="outline"
              className={
                resource.status === "Published"
                  ? "border-transparent bg-primary/10 text-primary"
                  : "border-transparent bg-muted text-muted-foreground"
              }
            >
              {resource.status}
            </Badge>
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {resource.type}
            {resource.subject ? ` · ${resource.subject}` : ""}
            {resource.semester ? ` · ${resource.semester}` : ""}
            {sizeLabel ? ` · ${sizeLabel}` : ""}
          </p>
        </div>
      </div>

      {error ? (
        <p className="mt-3 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-3 text-xs font-medium text-primary" role="status">
          {notice}
        </p>
      ) : null}

      <p className="mt-2 text-xs text-muted-foreground">
        {resource.status === "Draft"
          ? "Only you can see this draft. Publish it when the details are ready."
          : resource.status === "Published"
            ? "Visible to other students in the library."
            : "Not visible in Browse. You can publish it again at any time."}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link to="/resource/$id" params={{ id: resource.id }}>
            <Eye className="size-3.5" />
            Details
          </Link>
        </Button>

        {resource.status === "Published" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={statusMutation.isPending}
            onClick={() => setStatusToConfirm("Unpublished")}
          >
            Unpublish
          </Button>
        ) : (
          <Button
            size="sm"
            disabled={statusMutation.isPending}
            onClick={() => setStatusToConfirm("Published")}
          >
            {statusMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : null}
            Publish
          </Button>
        )}

        {confirmingDelete ? (
          <span className="flex items-center gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => void remove()}
            >
              {deleteMutation.isPending ? "Deleting…" : "Confirm delete"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={deleteMutation.isPending}
              onClick={() => setConfirmingDelete(false)}
            >
              Cancel
            </Button>
          </span>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirmingDelete(true)}>
            <Trash2 className="size-3.5" />
            Delete
          </Button>
        )}
      </div>

      <Dialog open={statusToConfirm !== null} onOpenChange={(open) => { if (!open && !statusMutation.isPending) setStatusToConfirm(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{statusToConfirm === "Published" ? "Publish this resource?" : "Unpublish this resource?"}</DialogTitle>
            <DialogDescription>
              {statusToConfirm === "Published"
                ? "Other students will be able to find and open this resource in Browse."
                : "Other students will no longer see this resource in Browse. You can publish it again later."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={statusMutation.isPending} onClick={() => setStatusToConfirm(null)}>Cancel</Button>
            <Button type="button" disabled={statusMutation.isPending} onClick={() => { if (statusToConfirm) void changeStatus(statusToConfirm); }}>
              {statusMutation.isPending ? "Updating…" : statusToConfirm === "Published" ? "Confirm publish" : "Confirm unpublish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(statusSuccess)} onOpenChange={(open) => { if (!open) setStatusSuccess(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{statusToConfirm === "Unpublished" ? "Resource unpublished" : "Resource published successfully"}</DialogTitle>
            <DialogDescription>{statusSuccess}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => { setStatusSuccess(""); setStatusToConfirm(null); }}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ContributionSummary({
  counts,
  total,
}: {
  counts: Record<ResourceStatus, number>;
  total: number;
}) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-foreground">Your contributions</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Resources you own, grouped by status.
      </p>

      <p className="font-display mt-4 text-3xl text-foreground">{total}</p>
      <p className="text-xs text-muted-foreground">
        {total === 1 ? "resource in total" : "resources in total"}
      </p>

      <ul className="mt-4 space-y-2">
        {RESOURCE_STATUSES.map((status) => (
          <li key={status} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">{status}</span>
            <Badge variant="outline" className="font-medium text-foreground">
              {counts[status]}
            </Badge>
          </li>
        ))}
      </ul>

      {total === 0 ? (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          You haven't uploaded a resource yet. Anything you add will be counted here.
        </p>
      ) : null}
    </section>
  );
}

function QuickLinks() {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-foreground">Quick links</h2>
      <div className="mt-3 flex flex-col gap-2">
        <Button asChild className="justify-start">
          <Link to="/upload">
            <Upload className="size-4" />
            Upload a resource
          </Link>
        </Button>
        <Button asChild variant="outline" className="justify-start">
          <Link to="/browse" search={DEFAULT_BROWSE_SEARCH}>
            <Compass className="size-4" />
            Browse resources
          </Link>
        </Button>
        <Button asChild variant="outline" className="justify-start">
          <Link to="/profile">
            <UserRound className="size-4" />
            My profile
          </Link>
        </Button>
        <Button asChild variant="outline" className="justify-start">
          <Link to="/settings">
            <Settings className="size-4" />
            Account settings
          </Link>
        </Button>
      </div>
    </section>
  );
}
