import type { SupabaseClient } from "@supabase/supabase-js";
import { canApplyForJobs, isManagerLike } from "@/lib/auth/scope";
import { ApiError } from "@/server/http/errors";
import type { User } from "@/types";

async function assertBidderAssignment(
  supabase: SupabaseClient,
  bidderId: string,
  profileId: string,
) {
  const { data, error } = await supabase
    .from("profile_bidder_assignments")
    .select("id")
    .eq("bidder_id", bidderId)
    .eq("candidate_profile_id", profileId)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(403, "Profile not assigned to you");
  }
}

async function getProfileOrgId(
  supabase: SupabaseClient,
  profileId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("candidate_profiles")
    .select("organization_id")
    .eq("id", profileId)
    .maybeSingle();

  if (error) throw error;
  return data?.organization_id ?? null;
}

async function getActorOrgId(
  supabase: SupabaseClient,
  actorId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", actorId)
    .single();

  if (error || !data?.organization_id) {
    throw new ApiError(500, "Could not resolve organization");
  }

  return data.organization_id;
}

export async function assertCanAccessCandidateProfile(
  supabase: SupabaseClient,
  actor: User,
  profileId: string,
): Promise<void> {
  const [profileOrgId, actorOrgId] = await Promise.all([
    getProfileOrgId(supabase, profileId),
    getActorOrgId(supabase, actor.id),
  ]);

  if (!profileOrgId) {
    throw new ApiError(404, "Profile not found");
  }

  if (profileOrgId !== actorOrgId) {
    throw new ApiError(403, "Forbidden");
  }

  if (isManagerLike(actor.role)) return;

  if (canApplyForJobs(actor.role)) {
    await assertBidderAssignment(supabase, actor.id, profileId);
    return;
  }

  throw new ApiError(403, "Forbidden");
}

export async function assertCanEditProfileExperiences(
  supabase: SupabaseClient,
  actor: User,
  profileId: string,
): Promise<void> {
  await assertCanAccessCandidateProfile(supabase, actor, profileId);
}
