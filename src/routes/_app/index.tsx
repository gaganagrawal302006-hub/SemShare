import { createFileRoute } from "@tanstack/react-router";
import {
  Flag,
  GraduationCap,
  RotateCcw,
  Search,
  ShieldCheck,
  ThumbsUp,
  UserX,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { DemoDataNotice } from "@/components/demo-data-notice";
import { ResourceCard } from "@/components/resource-card";
import { ResourceTypeIcon } from "@/components/resource-type-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEMO_PROFILE,
  DEMO_RESOURCES,
  RESOURCE_TYPES,
  isResourceDiscoverable,
  type ResourceType,
} from "@/lib/resource-data";
import { cn } from "@/lib/utils";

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

// Only published resources are discoverable; drafts, unpublished entries and
// items under review stay out of the public library.
const PUBLISHED_RESOURCES = DEMO_RESOURCES.filter(isResourceDiscoverable);

const TYPE_COUNTS: Record<ResourceType, number> = {
  Notes: 0,
  PYQ: 0,
  Assignment: 0,
  "Practical Material": 0,
  "YouTube Video/Playlist": 0,
  Other: 0,
};

for (const resource of PUBLISHED_RESOURCES) {
  TYPE_COUNTS[resource.type] += 1;
}

const PROFILE_STEPS: Array<{ label: string; value: string }> = [
  { label: "University", value: DEMO_PROFILE.university },
  { label: "College", value: DEMO_PROFILE.college },
  { label: "Course", value: DEMO_PROFILE.course },
  { label: "Branch", value: DEMO_PROFILE.branch },
  { label: "Scheme", value: DEMO_PROFILE.scheme },
  { label: "Batch", value: DEMO_PROFILE.batch },
  { label: "Semester", value: DEMO_PROFILE.semester },
  { label: "Subject", value: DEMO_PROFILE.subject },
  { label: "Unit", value: DEMO_PROFILE.unit },
];

type ResourceFilter = "All" | ResourceType;
type SortKey = "helpful" | "latest" | "rating";

const SORT_LABELS: Record<SortKey, string> = {
  helpful: "Most helpful",
  latest: "Recently updated",
  rating: "Highest rated",
};

const RECOGNITION_RULES = [
  {
    icon: ShieldCheck,
    title: "Verified students only",
    description: "Every contribution and helpful vote is tied to a verified college identity.",
  },
  {
    icon: ThumbsUp,
    title: "One helpful vote per student",
    description:
      "A student can mark a resource helpful once, so repeated clicks cannot inflate it.",
  },
  {
    icon: UserX,
    title: "No self-voting",
    description: "Contributors cannot mark their own uploads as helpful.",
  },
  {
    icon: Users,
    title: "Minimum participation thresholds",
    description:
      "A cohort needs enough eligible students and votes before its participation rate is shown.",
  },
  {
    icon: Flag,
    title: "Suspicious patterns excluded",
    description:
      "Bursts of votes from a handful of accounts are held out of rankings instead of rewarded.",
  },
];

// Illustrative figures for explaining the scoring idea — not platform statistics.
const EXAMPLE_COHORTS = [
  { college: "College A", cohort: "5,000 eligible students", votes: 300, rate: 6 },
  { college: "College B", cohort: "500 eligible students", votes: 120, rate: 24 },
];

function HomePage() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<ResourceFilter>("All");
  const [sort, setSort] = useState<SortKey>("helpful");

  const normalizedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    const matched = PUBLISHED_RESOURCES.filter((resource) => {
      const matchesType = typeFilter === "All" || resource.type === typeFilter;
      if (!matchesType) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        resource.title,
        resource.description,
        resource.subject,
        resource.unit,
        resource.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    return [...matched].sort((a, b) => {
      if (sort === "latest") {
        return new Date(b.updatedDate).getTime() - new Date(a.updatedDate).getTime();
      }
      if (sort === "rating") {
        return b.rating - a.rating || b.helpfulVotes - a.helpfulVotes;
      }
      return b.helpfulVotes - a.helpfulVotes || b.rating - a.rating;
    });
  }, [normalizedQuery, sort, typeFilter]);

  const scrollToLibrary = () => {
    if (typeof document === "undefined") {
      return;
    }
    document.getElementById("library")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectType = (type: ResourceFilter) => {
    setTypeFilter(type);
    scrollToLibrary();
  };

  const resetFilters = () => {
    setQuery("");
    setTypeFilter("All");
  };

  return (
    <>
      <section id="discover" className="scroll-mt-20 border-b border-border">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-8 lg:py-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <GraduationCap className="size-3.5 text-primary" aria-hidden="true" />
              Organized around your college curriculum
            </span>

            <h1 className="font-display mt-5 text-4xl leading-tight text-foreground sm:text-5xl">
              Find what you need. Share what you know.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              Notes, previous-year papers, assignments and practical material — filed by university,
              college, branch, semester and subject, so a useful resource stops disappearing into a
              group chat.
            </p>

            <form
              className="mt-6 flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                scrollToLibrary();
              }}
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <label htmlFor="resource-search" className="sr-only">
                  Search demo resources by title, subject, keyword or tag
                </label>
                <Input
                  id="resource-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search titles, subjects, keywords or tags"
                  className="h-11 pl-9"
                />
              </div>
              <Button type="submit" size="lg" className="h-11">
                Search
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {(["All", ...RESOURCE_TYPES] as ResourceFilter[]).map((type) => {
                const isActive = typeFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectType(type)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    {type}
                  </button>
                );
              })}
            </div>

            <DemoDataNotice className="mt-6" />
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <GraduationCap className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-foreground">Academic context</h2>
              <span className="ml-auto rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                Demo profile
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              SemShare reads one academic path and uses it to decide which resources reach you.
            </p>

            <ol className="mt-4 space-y-3 border-l border-dashed border-border pl-4">
              {PROFILE_STEPS.map((step) => (
                <li key={step.label} className="relative">
                  <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-primary" />
                  <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">
                    {step.label}
                  </span>
                  <span className="block text-sm font-medium text-foreground">{step.value}</span>
                </li>
              ))}
            </ol>

            <p className="mt-4 text-xs text-muted-foreground">
              In later phases this path becomes editable and drives matching, so students from other
              colleges can grow their own communities.
            </p>
          </div>
        </div>
      </section>

      <section id="categories" className="scroll-mt-20 border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Categories</p>
          <h2 className="font-display mt-1 text-2xl text-foreground sm:text-3xl">
            Every kind of material a semester needs
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Pick a category to filter the library below. Counts are from the sample data set, not
            from real students.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RESOURCE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => selectType(type)}
                aria-pressed={typeFilter === type}
                className={cn(
                  "group cursor-pointer rounded-xl border bg-card p-4 text-left shadow-sm transition-colors hover:border-primary/40 hover:bg-accent/40",
                  typeFilter === type && "border-primary/60 bg-accent/40",
                )}
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <ResourceTypeIcon type={type} />
                </span>
                <span className="mt-3 block text-sm font-semibold text-foreground">{type}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {TYPE_COUNTS[type]} demo {TYPE_COUNTS[type] === 1 ? "resource" : "resources"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="library" className="scroll-mt-20 border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Library</p>
              <h2 className="font-display mt-1 text-2xl text-foreground sm:text-3xl">
                Popular in the demo library
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {results.length} of {PUBLISHED_RESOURCES.length} published demo resources
                {typeFilter !== "All" ? ` · ${typeFilter}` : ""}
                {normalizedQuery ? ` · matching “${query.trim()}”` : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Sort by</span>
              <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
                <SelectTrigger className="h-9 w-[180px]" aria-label="Sort demo resources">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {SORT_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-border bg-card p-10 text-center">
              <h3 className="font-display text-lg text-foreground">
                No demo resources match your search
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                The sample library only holds a few entries. Try a different keyword, or reset the
                filters to see everything that exists today.
              </p>
              <Button variant="outline" className="mt-4" onClick={resetFilters}>
                <RotateCcw className="size-4" />
                Reset filters
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((resource) => (
                <ResourceCard key={resource.id} resource={resource} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="recognition" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Recognition</p>
          <h2 className="font-display mt-1 text-2xl text-foreground sm:text-3xl">
            Rankings that account for college size
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            A contributor from a college with 5,000 students should not outrank one from a college
            with 500 students just because more people could vote. SemShare plans to measure helpful
            votes against the eligible verified students in the same college, branch and semester
            instead of comparing raw totals.
          </p>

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
                helpful participation rate = helpful votes from verified students ÷ eligible
                registered students in the cohort × 100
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
                <span className="font-medium text-foreground">Known limitations.</span>{" "}
                Participation rates get noisy in small cohorts, drop when few students register, and
                need a minimum cohort size before they mean anything. The final scoring model is
                still being designed and is not implemented in this prototype — no leaderboard or
                badge here is real yet.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
