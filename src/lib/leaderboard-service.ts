import { useQuery } from "@tanstack/react-query";

import { getSupabaseClient } from "./supabase";

export interface OverallContributor {
  contributor_id: string;
  display_name: string;
  university_name: string | null;
  college_name: string | null;
  branch_name: string | null;
  semester_label: string | null;
  helpful_votes: number;
  published_resources: number;
}

export interface CollegeContributor {
  contributor_id: string;
  display_name: string;
  university_name: string | null;
  college_name: string | null;
  branch_name: string | null;
  semester_label: string | null;
  verified_voters: number;
  eligible_students: number;
  participation_rate: number;
  required_voters: number;
  reward_eligible: boolean;
  published_resources: number;
}

export interface LeaderboardCohort {
  university_name: string | null;
  college_name: string | null;
  branch_name: string | null;
  semester_label: string | null;
}

export interface ContributorLeaderboards {
  overall: OverallContributor[];
  college: CollegeContributor[];
  viewerCollegeVerified: boolean;
  viewerCohort: LeaderboardCohort | null;
}

interface LeaderboardPayload {
  overall?: OverallContributor[];
  college?: CollegeContributor[];
  viewerCollegeVerified?: boolean;
  viewerCohort?: LeaderboardCohort | null;
  error?: string;
}

/** Loads both ranking types from the authenticated resource-voting Edge Function. */
export async function loadContributorLeaderboards(): Promise<ContributorLeaderboards> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("Leaderboards are unavailable because the database connection is not configured.");
  }

  const { data, error } = await client.functions.invoke<LeaderboardPayload>("resource-voting", {
    body: { action: "leaderboards" },
  });

  if (error) {
    throw new Error(error.message || "Could not load contributor rankings.");
  }
  if (!data) {
    throw new Error("The leaderboard service returned an empty response.");
  }
  if (data.error) {
    throw new Error(data.error);
  }

  return {
    overall: Array.isArray(data.overall) ? data.overall : [],
    college: Array.isArray(data.college) ? data.college : [],
    viewerCollegeVerified: data.viewerCollegeVerified === true,
    viewerCohort: data.viewerCohort ?? null,
  };
}


/** Shared cached query so dashboard and leaderboard do not fetch rankings twice. */
export function useContributorLeaderboards() {
  const query = useQuery({
    queryKey: ["leaderboards"],
    queryFn: loadContributorLeaderboards,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    retry: 1,
  });

  return {
    rankings: query.data ?? null,
    loading: query.isPending,
    error: query.error instanceof Error ? query.error.message : "",
    refresh: () => void query.refetch(),
    refreshing: query.isFetching,
  };
}
