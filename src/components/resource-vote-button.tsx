import { useCallback, useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { getSupabaseClient } from "@/lib/supabase";

type VoteStats = { totalHelpfulVotes: number; collegeRewardVotes: number; voted: boolean };

export function ResourceVoteButton({ resourceId, ownerId }: { resourceId: string; ownerId: string | null }) {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<VoteStats>({ totalHelpfulVotes: 0, collegeRewardVotes: 0, voted: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !user) return;
    const { data, error: invokeError } = await client.functions.invoke("resource-voting", {
      body: { action: "stats", resourceId },
    });
    if (invokeError) throw invokeError;
    if (data?.error) throw new Error(data.error);
    setStats({
      totalHelpfulVotes: Number(data.totalHelpfulVotes ?? 0),
      collegeRewardVotes: Number(data.collegeRewardVotes ?? 0),
      voted: Boolean(data.voted),
    });
  }, [resourceId, user?.id]);

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load votes."));
  }, [load]);

  if (!user || user.id === ownerId) return null;

  const toggleVote = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: invokeError } = await client.functions.invoke("resource-voting", {
        body: { action: stats.voted ? "unvote" : "vote", resourceId },
      });
      if (invokeError) throw invokeError;
      if (data?.error) throw new Error(data.error);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your vote could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Was this resource helpful?</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats.totalHelpfulVotes} overall helpful {stats.totalHelpfulVotes === 1 ? "vote" : "votes"}.
            {" "}{stats.collegeRewardVotes} verified same-cohort reward votes.
          </p>
        </div>
        <Button type="button" size="sm" variant={stats.voted ? "secondary" : "default"} disabled={busy} onClick={() => void toggleVote()}>
          <ThumbsUp className="size-4" /> {busy ? "Saving…" : stats.voted ? "Helpful" : "Mark helpful"}
        </Button>
      </div>
      {profile?.collegeVerificationStatus !== "verified" ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Your vote counts toward the overall total. Verify your college in your profile for it to contribute to college rewards.
        </p>
      ) : null}
      {error ? <Alert variant="destructive" className="mt-3"><AlertDescription>{error}</AlertDescription></Alert> : null}
    </section>
  );
}
