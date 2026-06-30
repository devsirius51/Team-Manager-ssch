import type { SupabaseClient } from "@supabase/supabase-js";
import { BidderType, UserRole } from "@/types";
import type { Database } from "@/types/database";

type BillableInsert = Database["public"]["Tables"]["bidder_billable_events"]["Insert"];

export async function recordBidderBillableApply(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    bidderId: string;
    jobId: string;
    candidateProfileId: string;
  },
): Promise<void> {
  const { data: bidder, error: bidderError } = await supabase
    .from("profiles")
    .select("role, bidder_type, rate_per_bid")
    .eq("id", input.bidderId)
    .maybeSingle();

  if (bidderError || !bidder) return;
  if (bidder.role !== UserRole.BIDDER || bidder.bidder_type !== BidderType.EXTERNAL) {
    return;
  }

  const rate = bidder.rate_per_bid;
  if (rate == null || !Number.isFinite(Number(rate))) return;

  const amount = Number(rate);
  const row: BillableInsert = {
    organization_id: input.organizationId,
    bidder_id: input.bidderId,
    job_id: input.jobId,
    candidate_profile_id: input.candidateProfileId,
    rate_per_bid: amount,
    amount,
  };

  const { error } = await supabase
    .from("bidder_billable_events")
    .upsert(row, { onConflict: "bidder_id,job_id,candidate_profile_id", ignoreDuplicates: true });

  if (error) {
    console.error("Failed to record billable apply", error.message);
  }
}

export async function removeBidderBillableApply(
  supabase: SupabaseClient,
  input: {
    bidderId: string;
    jobId: string;
    candidateProfileId: string;
  },
): Promise<void> {
  const { error } = await supabase
    .from("bidder_billable_events")
    .delete()
    .eq("bidder_id", input.bidderId)
    .eq("job_id", input.jobId)
    .eq("candidate_profile_id", input.candidateProfileId);

  if (error) {
    console.error("Failed to remove billable apply", error.message);
  }
}
