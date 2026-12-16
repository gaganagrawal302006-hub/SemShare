import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Globe2, RefreshCw, ShieldCheck, Trophy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AccountPage } from "@/components/account-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import {
  loadContributorLeaderboards,
  type ContributorLeaderboards,
  type OverallContributor,
  type CollegeContributor,
} from "@/lib/leaderboard-service";

export const Route = createFileRoute("/_app/leaderboard")({
  head: () => ({
    meta: [
      { title: "Contributor Leaderboards — SemShare" },
      {
        name: "description",
        content: "Explore SemShare's overall contributor ranking and college-wise participation leaderboard.",
      },
    ],
  }),
  component: LeaderboardPage,
});

type RankingTab = "overall" | "college";

function LeaderboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<RankingTab>("overall");
  const [rankings, setRankings] = useState<ContributorLeaderboards | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRankings(await loadContributorLeaderboards());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load contributor rankings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const overallRank = rankings?.overall.findIndex((row) => row.contributor_id === user?.id) ?? -1;
  const collegeRank = rankings?.college.findIndex((row) => row.contributor_id === user?.id) ?? -1;

  return (
    <AccountPage
      eyebrow="Recognition"
      title="Contributor leaderboards"
      description="Two separate rankings recognise helpful contributions: a global ranking based on total helpful votes and a college-wise ranking based on participation within your academic cohort."
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryCard label="Overall contributors" value={rankings?.overall.length ?? "—"} detail="Students with published resources" />
          <SummaryCard label="Your overall position" value={overallRank >= 0 ? "#" + (overallRank + 1) : "—"} detail="Across all SemShare contributors" />
          <SummaryCard label="Your college position" value={collegeRank >= 0 ? "#" + (collegeRank + 1) : rankings?.viewerCollegeVerified ? "—" : "Verify"} detail="Within your college, branch and semester" />
        </div>

        <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Rankings</h2>
              <p className="mt-1 text-xs text-muted-foreground">Choose how contributors should be compared.</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => void refresh()} disabled={loading}>
              <RefreshCw className={loading ? "size-3.5 animate-spin" : "size-3.5"} />
              Refresh
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-muted p-1" role="group" aria-label="Choose leaderboard">
            <button
              type="button"
              aria-pressed={activeTab === "overall"}
              onClick={() => setActiveTab("overall")}
              className={activeTab === "overall" ? "flex min-h-10 items-center justify-center gap-2 rounded-md bg-background px-3 py-2 text-sm font-semibold text-foreground shadow-sm" : "flex min-h-10 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"}
            >
              <Globe2 className="size-4" />
              Overall Ranking
            </button>
            <button
              type="button"
              aria-pressed={activeTab === "college"}
              onClick={() => setActiveTab("college")}
              className={activeTab === "college" ? "flex min-h-10 items-center justify-center gap-2 rounded-md bg-background px-3 py-2 text-sm font-semibold text-foreground shadow-sm" : "flex min-h-10 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"}
            >
              <Building2 className="size-4" />
              College-wise Ranking
            </button>
          </div>

          {activeTab === "overall" ? (
            <div className="mt-5">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Trophy className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Overall contributor ranking</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Ranked by the total number of helpful votes received across every published resource. This ranking is global and does not require college verification.
                  </p>
                </div>
              </div>
              {loading ? <LeaderboardSkeleton /> : error ? <LoadError message={error} onRetry={() => void refresh()} /> : (
                <>
                  {overallRank >= 0 ? <YourRankNote rank={overallRank + 1} label="your overall position" /> : null}
                  {rankings?.overall.length ? <OverallTable rows={rankings.overall} /> : (
                    <EmptyState title="No contributors ranked yet" description="Students appear here once they publish a resource. Helpful votes will determine their overall position." />
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="mt-5">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <ShieldCheck className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">College-wise participation ranking</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Contributors are compared within the same college, branch and semester. The score is the number of distinct active verified students who found at least one of a contributor's resources helpful, divided by all registered students in that cohort.
                  </p>
                </div>
              </div>

              {rankings?.viewerCohort ? (
                <div className="mb-4 rounded-lg border bg-muted/40 p-3">
                  <p className="text-xs font-semibold text-foreground">{rankings.viewerCohort.college_name || "Your college"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[rankings.viewerCohort.university_name, rankings.viewerCohort.branch_name, rankings.viewerCohort.semester_label].filter(Boolean).join(" · ") || "Academic cohort details are incomplete"}
                  </p>
                </div>
              ) : null}

              {loading ? <LeaderboardSkeleton /> : error ? <LoadError message={error} onRetry={() => void refresh()} /> : !rankings?.viewerCollegeVerified ? (
                <div className="rounded-lg border border-dashed p-5 text-center">
                  <ShieldCheck className="mx-auto size-7 text-muted-foreground" />
                  <h4 className="mt-2 text-sm font-semibold text-foreground">College verification required</h4>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                    Complete active college verification to view your college-wise ranking. You can still appear in the overall ranking without college verification.
                  </p>
                  <Button asChild size="sm" className="mt-3">
                    <Link to="/profile">Verify your college</Link>
                  </Button>
                </div>
              ) : rankings.college.length ? (
                <>
                  {collegeRank >= 0 ? <YourRankNote rank={collegeRank + 1} label="your college-wise position" /> : null}
                  <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
                    Reward eligibility requires at least 5 registered students in the cohort and at least {rankings.college[0]?.required_voters ?? 3} distinct verified voters for each contributor. The leaderboard displays all verified students in your cohort who have published resources.
                  </p>
                  <CollegeTable rows={rankings.college} />
                </>
              ) : (
                <EmptyState
                  title="No college contributors yet"
                  description="There are no published contributors in your verified college, branch and semester cohort yet. Contributors will appear after publishing resources."
                />
              )}
            </div>
          )}
        </section>
      </div>
    </AccountPage>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: number | string; detail: string }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display mt-2 text-2xl text-foreground">{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
    </section>
  );
}

function YourRankNote({ rank, label }: { rank: number; label: string }) {
  return (
    <p className="mb-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-medium text-foreground">
      You are currently ranked #{rank} in {label}.
    </p>
  );
}

function OverallTable({ rows }: { rows: OverallContributor[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-3 font-medium">Rank</th>
            <th className="px-3 py-3 font-medium">Contributor</th>
            <th className="px-3 py-3 font-medium">Academic details</th>
            <th className="px-3 py-3 text-right font-medium">Helpful votes</th>
            <th className="px-3 py-3 text-right font-medium">Published resources</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={row.contributor_id} className={row.contributor_id ? "hover:bg-muted/30" : ""}>
              <td className="whitespace-nowrap px-3 py-3 font-semibold text-foreground">#{index + 1}</td>
              <td className="px-3 py-3">
                <span className="block font-medium text-foreground">{row.display_name}</span>
                {row.college_name ? <span className="mt-0.5 block max-w-52 truncate text-xs text-muted-foreground">{row.college_name}</span> : null}
              </td>
              <td className="px-3 py-3 text-xs text-muted-foreground">
                {[row.branch_name, row.semester_label, row.university_name].filter(Boolean).join(" · ") || "Academic details not added"}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">{row.helpful_votes.toLocaleString()}</td>
              <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{row.published_resources.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CollegeTable({ rows }: { rows: CollegeContributor[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-3 font-medium">Rank</th>
            <th className="px-3 py-3 font-medium">Contributor</th>
            <th className="px-3 py-3 font-medium">Helpful participation</th>
            <th className="px-3 py-3 text-right font-medium">Published resources</th>
            <th className="px-3 py-3 font-medium">Reward status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => {
            const progress = Math.min(100, Math.max(0, row.participation_rate));
            const rewardLabel = row.reward_eligible
              ? "Reward eligible"
              : row.eligible_students < 5
                ? "Cohort too small"
                : Math.max(0, row.required_voters - row.verified_voters) + " more verified voters needed";
            return (
              <tr key={row.contributor_id} className="hover:bg-muted/30">
                <td className="whitespace-nowrap px-3 py-3 font-semibold text-foreground">#{index + 1}</td>
                <td className="px-3 py-3">
                  <span className="block font-medium text-foreground">{row.display_name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {row.branch_name || "Branch not set"} · {row.semester_label || "Semester not set"}
                  </span>
                </td>
                <td className="min-w-48 px-3 py-3">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground tabular-nums">{row.participation_rate.toFixed(2)}%</span>
                    <span className="text-muted-foreground tabular-nums">{row.verified_voters}/{row.eligible_students} students</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: progress + "%" }} />
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{row.published_resources.toLocaleString()}</td>
                <td className="px-3 py-3">
                  <Badge variant={row.reward_eligible ? "default" : "outline"}>{rewardLabel}</Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading leaderboard">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button size="sm" variant="outline" onClick={onRetry}>Try again</Button>
      </AlertDescription>
    </Alert>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-dashed p-6 text-center">
      <Trophy className="mx-auto size-7 text-muted-foreground" />
      <h4 className="mt-2 text-sm font-semibold text-foreground">{title}</h4>
      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
