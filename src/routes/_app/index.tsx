import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  GraduationCap,
  Search,
  ShieldCheck,
  ThumbsUp,
  Upload,
  Trophy,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { ResourceCard } from "@/components/resource-card";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Button } from "@/components/ui/button";
import { SearchableInput } from "@/components/searchable-input";
import { useAuth } from "@/lib/auth-context";
import { RESOURCE_TYPES, type ResourceType } from "@/lib/resource-data";
import { DEFAULT_BROWSE_SEARCH, sortResources } from "@/lib/resource-query";
import { usePublishedResources } from "@/lib/resource-queries";

export const Route = createFileRoute("/_app/")({
  head: () => ({
    meta: [
      { title: "SemShare — Find resources for your curriculum" },
      {
        name: "description",
        content:
          "Discover and share notes, previous-year papers, assignments and practical material organized by university, college, branch, semester and subject.",
      },
      { property: "og:title", content: "SemShare — Find resources for your curriculum" },
      {
        property: "og:description",
        content:
          "A curriculum-aware resource library for college students: browse by college, branch, semester and subject.",
      },
    ],
  }),
  component: HomePage,
});

const EMPTY_TYPE_COUNTS: Record<ResourceType, number> = {
  Notes: 0,
  PYQ: 0,
  Assignment: 0,
  "Practical Material": 0,
  "YouTube Video/Playlist": 0,
  Other: 0,
};

function countByType(resources: { type: ResourceType }[]): Record<ResourceType, number> {
  const counts = { ...EMPTY_TYPE_COUNTS };
  for (const resource of resources) {
    counts[resource.type] += 1;
  }
  return counts;
}

// The academic levels every resource is filed under. Labels only — no sample
// values, so nothing here can be mistaken for real data.
const ACADEMIC_LEVELS: string[] = [
  "University",
  "College",
  "Course",
  "Branch",
  "Scheme",
  "Batch",
  "Semester",
  "Subject",
  "Unit",
];

const CATEGORY_CHIP_CLASS =
  "cursor-pointer rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

const RECOGNITION_RULES = [
  {
    icon: Trophy,
    title: "Overall contributor ranking",
    description: "Ranks students by the total helpful votes received across all their published resources.",
  },
  {
    icon: Building2,
    title: "College-wise participation",
    description: "Compares contributors in the same college, branch and semester using verified-student participation rather than raw vote totals.",
  },
  {
    icon: ThumbsUp,
    title: "One vote per resource",
    description: "A signed-in student can mark each published resource helpful once and cannot vote for their own upload.",
  },
  {
    icon: ShieldCheck,
    title: "Verified college contributions",
    description: "Only currently verified college identities contribute to the college-wise score and reward threshold.",
  },
  {
    icon: Users,
    title: "Minimum participation threshold",
    description: "College rewards require at least five registered students in a cohort and enough distinct verified voters.",
  },
];

// Illustrative figures for explaining the scoring idea — not platform statistics.
const EXAMPLE_COHORTS = [
  { college: "College A", cohort: "5,000 eligible students", votes: 300, rate: 6 },
  { college: "College B", cohort: "500 eligible students", votes: 120, rate: 24 },
];

function HomePage() {
  const navigate = useNavigate();
  const { status, user } = useAuth();
  const [query, setQuery] = useState("");

  const {
    resources: publishedResources,
    isPending: libraryPending,
    isError: libraryError,
    error: libraryErrorInfo,
  } = usePublishedResources(user?.id ?? null);
  const typeCounts = useMemo(() => countByType(publishedResources), [publishedResources]);
  // A short preview for the homepage; the full, filterable list lives on /browse.
  const featuredResources = useMemo(
    () => sortResources(publishedResources, "latest").slice(0, 3),
    [publishedResources],
  );
  const searchSuggestions = useMemo(() => {
    const values = new Set<string>();
    for (const resource of publishedResources) {
      for (const value of [resource.title, resource.subject, resource.unit, ...resource.tags]) {
        const trimmed = value?.trim();
        if (trimmed) values.add(trimmed);
      }
    }
    return [...values].sort((a, b) => a.localeCompare(b)).slice(0, 100);
  }, [publishedResources]);

  const goToBrowse = (search: typeof DEFAULT_BROWSE_SEARCH) => {
    navigate({ to: "/browse", search });
  };

  return (
    <main className="home-v2">
      <section id="discover" className="home-v2__hero scroll-mt-20">
        <div className="home-v2__hero-inner mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:px-8 lg:py-24">
          <div className="home-v2__hero-copy">
            <span className="home-v2__eyebrow home-v2__hero-eyebrow inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
              <GraduationCap className="size-3.5" aria-hidden="true" />
              A shared study library, built around your curriculum
            </span>

            <h1 className="home-v2__hero-title mt-6 text-4xl leading-tight sm:text-6xl">
              Make every semester <span>a little easier.</span>
            </h1>

            <p className="home-v2__hero-copy-text mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
              Find notes, previous-year papers, assignments and practicals from students who know
              your syllabus — organised by college, branch, semester and subject.
            </p>

            <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <Button asChild variant="destructive" size="lg" className="h-11 px-6">
                <Link to="/upload">
                  <Upload className="size-4" aria-hidden="true" />
                  Upload a resource
                </Link>
              </Button>
              <p className="text-sm text-muted-foreground">
                Have notes, papers or assignments? Share them with your college.
              </p>
            </div>

            <form
              className="home-v2__search mt-4 flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                goToBrowse({ ...DEFAULT_BROWSE_SEARCH, q: query.trim() });
              }}
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="resource-search" className="sr-only">
                  Search resources by title, description, subject, unit or tag
                </label>
                <SearchableInput
                  id="resource-search"
                  value={query}
                  options={searchSuggestions}
                  onValueChange={setQuery}
                  placeholder="Search titles, subjects, keywords or tags"
                  className="h-11 pl-9"
                  autoComplete="off"
                />
              </div>
              <Button type="submit" size="lg" className="home-v2__search-button h-11">
                Find resources <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Browse by category">
              {RESOURCE_TYPES.map((type) => (
                <Link
                  key={type}
                  to="/browse"
                  search={{ ...DEFAULT_BROWSE_SEARCH, type }}
                  className={CATEGORY_CHIP_CLASS}
                >
                  {type}
                </Link>
              ))}
            </div>

            {status === "ready" && !user ? (
              <div className="home-v2__welcome-card mt-6 flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">New to SemShare?</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Create an account to save your curriculum and contribute resources. Already a
                    member? Sign in to reach your dashboard.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button asChild size="lg" className="h-11">
                    <Link to="/signup">Create account</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-11">
                    <Link to="/login" search={{ redirect: "/profile" }}>
                      Sign in
                    </Link>
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          <aside className="home-v2__path-card">
            <div className="home-v2__path-card-top">
              <span>YOUR STUDY SPACE</span>
              <span className="home-v2__path-status"><span /> CURRICULUM-FIRST</span>
            </div>
            <div className="home-v2__path-heading">
              <span className="home-v2__path-icon"><GraduationCap className="size-6" aria-hidden="true" /></span>
              <div>
                <h2>Everything in its place.</h2>
                <p>From your university down to the exact unit.</p>
              </div>
            </div>
            <div className="home-v2__path-list" aria-label="Academic organisation">
              {ACADEMIC_LEVELS.map((level, index) => (
                <span key={level} className="home-v2__path-item">
                  <span>{String(index + 1).padStart(2, "0")}</span>{level}
                </span>
              ))}
            </div>

            <div className="home-v2__path-card-bottom">
              <p>Set your path once. Keep every upload organised.</p>
              <Link to="/profile" className="home-v2__path-link">
                Set up profile <ArrowRight className="size-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section id="categories" className="home-v2__section home-v2__categories scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Categories</p>
          <h2 className="font-display mt-1 text-2xl text-foreground sm:text-3xl">
            Every kind of material a semester needs
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Pick a category to open the browse page filtered to it.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RESOURCE_TYPES.map((type) => (
              <Link
                key={type}
                to="/browse"
                search={{ ...DEFAULT_BROWSE_SEARCH, type }}
                className="home-v2__category-card group cursor-pointer rounded-xl border p-4 text-left transition-colors"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <ResourceTypeIcon type={type} />
                </span>
                <span className="mt-3 block text-sm font-semibold text-foreground">{type}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {typeCounts[type]} {typeCounts[type] === 1 ? "resource" : "resources"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="library" className="home-v2__section home-v2__library scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Library</p>
              <h2 className="font-display mt-1 text-2xl text-foreground sm:text-3xl">
                Recently published
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {libraryPending
                  ? "Loading the latest resources…"
                  : `${publishedResources.length} published ${
                      publishedResources.length === 1 ? "resource" : "resources"
                    } · showing the ${featuredResources.length} most recent`}
              </p>
            </div>

            <Button asChild variant="outline">
              <Link to="/browse" search={DEFAULT_BROWSE_SEARCH}>
                Browse all resources
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          {libraryError ? (
            <p
              role="status"
              className="mt-6 rounded-xl border border-dashed border-border bg-muted/40 p-6 text-sm text-muted-foreground"
            >
              The library could not be loaded right now
              {libraryErrorInfo?.message ? `: ${libraryErrorInfo.message}` : "."}{" "}
              <Link
                to="/browse"
                search={DEFAULT_BROWSE_SEARCH}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Open the library
              </Link>{" "}
              to try again.
            </p>
          ) : libraryPending ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status">
              {[0, 1, 2].map((key) => (
                <div key={key} className="h-56 animate-pulse rounded-xl border bg-muted/40" />
              ))}
            </div>
          ) : featuredResources.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-border bg-card p-10 text-center">
              <h3 className="font-display text-lg text-foreground">No resources available yet</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Be the first to contribute. Upload your notes, previous-year papers or assignments
                and publish them to the library.
              </p>
              <Button asChild className="mt-4">
                <Link to="/upload">Upload a resource</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {featuredResources.map((resource) => (
                <ResourceCard key={resource.id} resource={resource} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="recognition" className="home-v2__section home-v2__recognition scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Recognition</p>
          <h2 className="font-display mt-1 text-2xl text-foreground sm:text-3xl">
            Rankings that account for college size
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            SemShare keeps two rankings separate. Overall Ranking uses total helpful votes across published resources. College-wise Ranking compares distinct verified-student participation within the same college, branch and semester cohort, so a larger college does not win simply because it has more students.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/leaderboard">Explore contributor leaderboards <ArrowRight className="size-4" /></Link>
          </Button>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_1fr]">
            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-foreground">Illustrative example</h3>
                <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                  Not platform data
                </span>
              </div>

              <ul className="mt-4 space-y-4">
                {EXAMPLE_COHORTS.map((cohort) => (
                  <li key={cohort.college}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-foreground">{cohort.college}</span>
                      <span className="text-muted-foreground">
                        {cohort.rate.toFixed(1)}% helpful
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${cohort.rate}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {cohort.cohort} · {cohort.votes} helpful votes received
                    </p>
                  </li>
                ))}
              </ul>

              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Raw vote totals would put College A's contributor ahead. Participation relative to
                the cohort reverses that, which is the behaviour we want.
              </p>

              <code className="mt-4 block rounded-lg border border-border bg-muted/60 p-3 font-mono text-xs leading-relaxed text-foreground">
                college participation rate = distinct active verified students who found a contributor's
                resources helpful ÷ all registered students in that college, branch and semester cohort × 100
              </code>
            </div>

            <div className="space-y-4">
              <ul className="space-y-3">
                {RECOGNITION_RULES.map((rule) => (
                  <li
                    key={rule.title}
                    className="flex gap-3 rounded-xl border bg-card p-4 shadow-sm"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <rule.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-foreground">
                        {rule.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {rule.description}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>

              <p className="rounded-xl border border-dashed border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">Reward rules.</span>{" "}
                College-wise rewards require at least 5 registered students in the cohort and at
                least max(3, ceil(2% of the cohort)) distinct active verified voters. Students must
                have active college verification to view that college-wise ranking. Overall Ranking
                remains available independently of college verification.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
