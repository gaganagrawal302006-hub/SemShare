import { useEffect, useState } from "react";
import { ThumbsUp } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { getSupabaseClient } from "@/lib/supabase";

type VoteStats = { total_helpful_votes: number; college_reward_votes: number };

export function ResourceVoteButton({ resourceId, ownerId }: { resourceId: string; ownerId: string | null }) {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<VoteStats>({ total_helpful_votes: 0, college_reward_votes: 0 });
  const [voted, setVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const client = getSupabaseClient();
    if (!client || !user) return;
    const [{ data: statsRow, error: statsError }, { data: ownVote, error: voteError }] = await Promise.all([
      client.from("resource_vote_stats").select("total_helpful_votes,college_reward_votes").eq("resource_id", resourceId).maybeSingle(),
      client.from("resource_votes").select("resource_id").eq("resource_id", resourceId).eq("user_id", user.id).maybeSingle(),
    ]);
    if (statsError || voteError) {
      setError(statsError?.message ?? voteError?.message ?? "Could not load votes.");
      return;
    }
    setStats({
      total_helpful_votes: statsRow?.total_helpful_votes ?? 0,
      college_reward_votes: statsRow?.college_reward_votes ?? 0,
    });
    setVoted(Boolean(ownVote));
  };

  useEffect(() => { void load(); }, [resourceId, user?.id]);

  if (!user || user.id === ownerId) return null;

  const toggleVote = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    setBusy(true); setError("");
    try {
      if (voted) {
        const { error: removeError } = await client.from("resource_votes").delete()
          .eq("resource_id", resourceId).eq("user_id", user.id);
        if (removeError) throw removeError;
      } else {
        const { error: addError } = await client.from("resource_votes")
          .insert({ resource_id: resourceId, user_id: user.id });
        if (addError) throw addError;
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your vote could not be saved.");
    } finally { setBusy(false); }
  };

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Was this resource helpful?</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats.total_helpful_votes} overall helpful {stats.total_helpful_votes === 1 ? "vote" : "votes"}.
            {" "}{stats.college_reward_votes} verified same-college reward votes.
          </p>
        </div>
        <Button type="button" size="sm" variant={voted ? "secondary" : "default"} disabled={busy} onClick={() => void toggleVote()}>
          <ThumbsUp className="size-4" /> {busy ? "Saving…" : voted ? "Helpful" : "Mark helpful"}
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
