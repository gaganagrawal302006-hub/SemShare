import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, Settings, UserRound } from "lucide-react";
import { useMemo } from "react";

import { AccountPage } from "@/components/account-page";
import { ResourceCard } from "@/components/resource-card";
import { VerificationBadge } from "@/components/verification-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth, type AppProfile } from "@/lib/auth-context";
import { RESOURCE_STATUSES, type Resource, type ResourceStatus } from "@/lib/resource-data";
import { useOwnResources } from "@/lib/resource-queries";
import { DEFAULT_BROWSE_SEARCH } from "@/lib/resource-query";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SemShare" },
      {
        name: "description",
        content: "Your SemShare account, academic path and contributed resources in one place.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user, profile, profileLoading } = useAuth();
  const ownResources = useOwnResources(user?.id ?? null);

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

  const recentResources = ownResources.slice(0, 3);
  const displayName = profile?.displayName ?? user?.email ?? "there";

  return (
    <AccountPage
      eyebrow="Dashboard"
      title="Welcome back"
      description="A snapshot of your account, academic path and contributions."
      signInRedirect="/dashboard"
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
            <RecentlyContributed resources={recentResources} />
          </div>

          <div className="space-y-6">
            <ContributionSummary counts={statusCounts} total={ownResources.length} />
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
          You haven't contributed a resource yet. Anything you add in future will be counted here.
        </p>
      ) : null}
    </section>
  );
}

function RecentlyContributed({ resources }: { resources: Resource[] }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Recently contributed</h2>
        <Badge variant="outline" className="font-medium text-muted-foreground">
          {resources.length}
        </Badge>
      </div>
      {resources.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Nothing here yet. Drafts, items under review and published resources will all appear in
          this list.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {resources.map((resource) => (
            <li key={resource.id}>
              <ResourceCard resource={resource} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function QuickLinks() {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-foreground">Quick links</h2>
      <div className="mt-3 flex flex-col gap-2">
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
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Uploading new resources isn't available yet — contributing arrives with a later phase, so no
        upload button is shown until it is wired up.
      </p>
    </section>
  );
}
