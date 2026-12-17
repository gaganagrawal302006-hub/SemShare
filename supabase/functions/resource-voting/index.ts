import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const PAGE_SIZE = 1000;
const norm = (value: string | null | undefined) =>
  (value ?? "").trim().toLowerCase().replace(/\s+/g, " ") || "all";

const cohortKey = (profile: any) =>
  [
    profile?.college_identity_key ?? "",
    norm(profile?.branch_name),
    norm(profile?.semester_label),
  ].join("|");

const verified = (profile: any) =>
  profile?.college_verification_status === "verified" &&
  Boolean(profile.college_email_verified_expires_at) &&
  new Date(profile.college_email_verified_expires_at).getTime() > Date.now() &&
  Boolean(profile.college_identity_key);

const sortByName = (left: string, right: string) =>
  left.localeCompare(right, undefined, { sensitivity: "base" });

async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => Promise<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const secretJson = Deno.env.get("SUPABASE_SECRET_KEYS");
    const secret = secretJson
      ? JSON.parse(secretJson).default
      : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret) throw new Error("Server database key is not configured.");

    const admin = createClient(url, secret, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const header = req.headers.get("Authorization");
    if (!header?.startsWith("Bearer ")) {
      return json({ error: "Sign in to use helpful voting." }, 401);
    }

    const { data: userData, error: userError } = await admin.auth.getUser(header.slice(7));
    if (userError || !userData.user) {
      return json({ error: "Your session is invalid. Please sign in again." }, 401);
    }

    const userId = userData.user.id;
    const body = await req.json();
    const action = String(body.action ?? "");

    if (["vote", "unvote", "stats"].includes(action)) {
      const resourceId = String(body.resourceId ?? "");
      if (!resourceId) return json({ error: "Resource ID is required." }, 400);

      const { data: resource, error: resourceError } = await admin
        .from("resources")
        .select("id,owner_id,status")
        .eq("id", resourceId)
        .maybeSingle();
      if (resourceError) throw resourceError;
      if (!resource || resource.status !== "published") {
        return json({ error: "Only published resources can receive votes." }, 404);
      }
      if (resource.owner_id === userId) {
        return json({ error: "You cannot vote for your own resource." }, 403);
      }

      if (action === "vote") {
        const { error } = await admin.from("resource_votes").insert({
          user_id: userId,
          resource_id: resourceId,
        });
        if (error && error.code !== "23505") throw error;
      } else if (action === "unvote") {
        const { error } = await admin
          .from("resource_votes")
          .delete()
          .eq("user_id", userId)
          .eq("resource_id", resourceId);
        if (error) throw error;
      }

      const { data: votes, error: votesError } = await admin
        .from("resource_votes")
        .select("user_id")
        .eq("resource_id", resourceId);
      if (votesError) throw votesError;

      const voterIds = [...new Set((votes ?? []).map((vote: any) => vote.user_id))];
      const { data: profiles, error: profilesError } = await admin
        .from("profiles")
        .select("id,college_verification_status,college_email_verified_expires_at,college_identity_key,branch_name,semester_label")
        .in("id", [...new Set([resource.owner_id, ...voterIds].filter(Boolean))]);
      if (profilesError) throw profilesError;

      const profileMap = new Map((profiles ?? []).map((profile: any) => [profile.id, profile]));
      const owner = profileMap.get(resource.owner_id);
      const collegeRewardVotes = verified(owner)
        ? voterIds.filter((id: string) => {
            const voter = profileMap.get(id);
            return verified(voter) && cohortKey(voter) === cohortKey(owner);
          }).length
        : 0;

      return json({
        totalHelpfulVotes: voterIds.length,
        collegeRewardVotes,
        voted: voterIds.includes(userId),
      });
    }

    if (action === "resource-popularity") {
      // Return aggregate counts only; voter identities are never exposed to clients.
      const [publishedResources, votes] = await Promise.all([
        fetchAllRows((from, to) =>
          admin
            .from("resources")
            .select("id")
            .eq("status", "published")
            .range(from, to),
        ),
        fetchAllRows((from, to) =>
          admin.from("resource_votes").select("resource_id").range(from, to),
        ),
      ]);

      const publishedIds = new Set((publishedResources as any[]).map((resource) => resource.id));
      const counts: Record<string, number> = {};
      for (const vote of votes as any[]) {
        if (!publishedIds.has(vote.resource_id)) continue;
        counts[vote.resource_id] = (counts[vote.resource_id] ?? 0) + 1;
      }
      return json({ counts });
    }

    if (action === "leaderboards") {
      const { data: viewer, error: viewerError } = await admin
        .from("profiles")
        .select("id,university_name,college_name,branch_name,semester_label,college_identity_key,college_verification_status,college_email_verified_expires_at")
        .eq("id", userId)
        .single();
      if (viewerError) throw viewerError;

      // Supabase returns up to 1,000 rows by default. Read every page so rankings
      // do not silently become incomplete when the platform grows.
      const [profiles, resources, votes] = await Promise.all([
        fetchAllRows((from, to) =>
          admin
            .from("profiles")
            .select("id,display_name,university_name,college_name,branch_name,semester_label,college_verification_status,college_email_verified_expires_at,college_identity_key")
            .range(from, to),
        ),
        fetchAllRows((from, to) =>
          admin
            .from("resources")
            .select("id,owner_id")
            .eq("status", "published")
            .not("owner_id", "is", null)
            .range(from, to),
        ),
        fetchAllRows((from, to) =>
          admin.from("resource_votes").select("user_id,resource_id").range(from, to),
        ),
      ]);

      const profileMap = new Map(profiles.map((profile: any) => [profile.id, profile]));
      const ownerByResource = new Map<string, string>();
      const publishedResourcesByOwner = new Map<string, number>();

      for (const resource of resources as any[]) {
        if (!resource.owner_id) continue;
        ownerByResource.set(resource.id, resource.owner_id);
        publishedResourcesByOwner.set(
          resource.owner_id,
          (publishedResourcesByOwner.get(resource.owner_id) ?? 0) + 1,
        );
      }

      const overallVotesByOwner = new Map<string, number>();
      for (const vote of votes as any[]) {
        const ownerId = ownerByResource.get(vote.resource_id);
        if (!ownerId) continue;
        overallVotesByOwner.set(ownerId, (overallVotesByOwner.get(ownerId) ?? 0) + 1);
      }

      // Include every student with at least one published resource, including
      // contributors with zero votes, rather than hiding new contributors.
      const overall = [...publishedResourcesByOwner.entries()]
        .flatMap(([contributorId, publishedResources]) => {
          const profile = profileMap.get(contributorId);
          if (!profile) return [];
          return [{
            contributor_id: contributorId,
            display_name: profile.display_name?.trim() || "Student",
            university_name: profile.university_name ?? null,
            college_name: profile.college_name ?? null,
            branch_name: profile.branch_name ?? null,
            semester_label: profile.semester_label ?? null,
            helpful_votes: overallVotesByOwner.get(contributorId) ?? 0,
            published_resources: publishedResources,
          }];
        })
        .sort((left, right) =>
          right.helpful_votes - left.helpful_votes ||
          right.published_resources - left.published_resources ||
          sortByName(left.display_name, right.display_name)
        );

      // Every registered profile with a college identity key is in the denominator.
      // Only currently verified students contribute to the numerator and reward rule.
      const registeredProfiles = profiles.filter((profile: any) =>
        Boolean(profile.college_identity_key)
      );
      const verifiedProfiles = profiles.filter(verified);
      const population = new Map<string, number>();

      for (const student of registeredProfiles) {
        const key = cohortKey(student);
        population.set(key, (population.get(key) ?? 0) + 1);
      }

      const verifiedVotersByOwner = new Map<string, Set<string>>();
      for (const vote of votes as any[]) {
        const ownerId = ownerByResource.get(vote.resource_id);
        if (!ownerId) continue;

        const owner = profileMap.get(ownerId);
        const voter = profileMap.get(vote.user_id);
        if (!owner || !voter || !verified(owner) || !verified(voter)) continue;
        if (cohortKey(owner) !== cohortKey(voter)) continue;

        if (!verifiedVotersByOwner.has(ownerId)) {
          verifiedVotersByOwner.set(ownerId, new Set());
        }
        verifiedVotersByOwner.get(ownerId)!.add(vote.user_id);
      }

      const viewerKey = cohortKey(viewer);
      const viewerCollegeVerified = verified(viewer);
      const viewerCohort = {
        university_name: viewer.university_name ?? null,
        college_name: viewer.college_name ?? null,
        branch_name: viewer.branch_name ?? null,
        semester_label: viewer.semester_label ?? null,
      };

      const college = viewerCollegeVerified
        ? verifiedProfiles
            .filter((profile: any) =>
              cohortKey(profile) === viewerKey &&
              (publishedResourcesByOwner.get(profile.id) ?? 0) > 0
            )
            .map((profile: any) => {
              const eligibleStudents = population.get(viewerKey) ?? 0;
              const verifiedVoters = verifiedVotersByOwner.get(profile.id)?.size ?? 0;
              const requiredVoters = Math.max(3, Math.ceil(eligibleStudents * 0.02));
              return {
                contributor_id: profile.id,
                display_name: profile.display_name?.trim() || "Student",
                university_name: profile.university_name ?? null,
                college_name: profile.college_name ?? null,
                branch_name: profile.branch_name ?? null,
                semester_label: profile.semester_label ?? null,
                verified_voters: verifiedVoters,
                eligible_students: eligibleStudents,
                participation_rate: eligibleStudents
                  ? Math.round((verifiedVoters / eligibleStudents) * 10000) / 100
                  : 0,
                required_voters: requiredVoters,
                reward_eligible:
                  eligibleStudents >= 5 && verifiedVoters >= requiredVoters,
                published_resources: publishedResourcesByOwner.get(profile.id) ?? 0,
              };
            })
            .sort((left, right) =>
              right.participation_rate - left.participation_rate ||
              right.verified_voters - left.verified_voters ||
              right.published_resources - left.published_resources ||
              sortByName(left.display_name, right.display_name)
            )
        : [];

      return json({
        overall,
        college,
        viewerCollegeVerified,
        viewerCohort,
      });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("[resource-voting]", error);
    return json(
      { error: error instanceof Error ? error.message : "Voting request failed." },
      500,
    );
  }
});
