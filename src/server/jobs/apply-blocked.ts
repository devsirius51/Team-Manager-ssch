import type { SupabaseClient } from "@supabase/supabase-js";
import { isCouldNotApplyReason } from "@/modules/job-links/apply-status";
import { isManagerLike } from "@/lib/auth/scope";
import { ApiError } from "@/server/http/errors";
import type { User } from "@/types";
import type { Database } from "@/types/database";

type JobFlagRow = Pick<
  Database["public"]["Tables"]["jobs"]["Row"],
  | "apply_blocked_reason"
  | "apply_blocked_at"
  | "apply_blocked_by_id"
  | "apply_blocked_manual"
>;

/**
 * Manager/admin sets or clears the org-wide apply-blocked flag on a job link.
 */
export async function setJobApplyBlockedByManager(
  supabase: SupabaseClient,
  actor: User,
  jobId: string,
  reason: string | null,
): Promise<void> {
  if (!isManagerLike(actor.role)) {
    throw new ApiError(403, "Only managers and admins can flag jobs for the team");
  }

  const trimmed = reason?.trim() || null;

  if (trimmed && !isCouldNotApplyReason(trimmed)) {
    throw new ApiError(400, "Select a valid couldn't-apply reason");
  }

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, organization_id")
    .eq("id", jobId)
    .maybeSingle();

  if (jobError) {
    throw new ApiError(500, jobError.message);
  }
  if (!job) {
    throw new ApiError(404, "Job not found");
  }

  if (trimmed) {
    const { data: current } = await supabase
      .from("jobs")
      .select("apply_blocked_reason")
      .eq("id", jobId)
      .maybeSingle();

    const isNew = !current?.apply_blocked_reason;
    const { error } = await supabase
      .from("jobs")
      .update({
        apply_blocked_reason: trimmed,
        apply_blocked_manual: true,
        ...(isNew
          ? {
              apply_blocked_at: new Date().toISOString(),
              apply_blocked_by_id: actor.id,
            }
          : {
              apply_blocked_by_id: actor.id,
            }),
      })
      .eq("id", jobId);

    if (error) {
      throw new ApiError(500, error.message);
    }
    return;
  }

  const { error } = await supabase
    .from("jobs")
    .update({
      apply_blocked_reason: null,
      apply_blocked_at: null,
      apply_blocked_by_id: null,
      apply_blocked_manual: false,
    })
    .eq("id", jobId);

  if (error) {
    throw new ApiError(500, error.message);
  }
}

/**
 * Keep jobs.apply_blocked_* in sync with job_profile_tags.
 * Manual manager flags are preserved until cleared by a manager/admin.
 */
export async function syncJobApplyBlockedFlag(
  supabase: SupabaseClient,
  jobId: string,
  actorId?: string,
): Promise<void> {
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select(
      "apply_blocked_reason, apply_blocked_at, apply_blocked_by_id, apply_blocked_manual",
    )
    .eq("id", jobId)
    .maybeSingle();

  if (jobError) {
    throw new ApiError(500, jobError.message);
  }

  const current = job as JobFlagRow | null;

  if (current?.apply_blocked_manual) {
    return;
  }

  const { data: tags, error: tagsError } = await supabase
    .from("job_profile_tags")
    .select("skip_reason, applied, updated_at")
    .eq("job_id", jobId);

  if (tagsError) {
    throw new ApiError(500, tagsError.message);
  }

  const blockedTag = (tags ?? [])
    .filter((tag) => !tag.applied && isCouldNotApplyReason(tag.skip_reason))
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""))[0];

  if (!blockedTag?.skip_reason) {
    if (current?.apply_blocked_reason) {
      const { error } = await supabase
        .from("jobs")
        .update({
          apply_blocked_reason: null,
          apply_blocked_at: null,
          apply_blocked_by_id: null,
          apply_blocked_manual: false,
        })
        .eq("id", jobId);

      if (error) {
        throw new ApiError(500, error.message);
      }
    }
    return;
  }

  const isNew = !current?.apply_blocked_reason;
  const { error: updateError } = await supabase
    .from("jobs")
    .update({
      apply_blocked_reason: blockedTag.skip_reason,
      apply_blocked_manual: false,
      ...(isNew
        ? {
            apply_blocked_at: new Date().toISOString(),
            apply_blocked_by_id: actorId ?? null,
          }
        : {}),
    })
    .eq("id", jobId);

  if (updateError) {
    throw new ApiError(500, updateError.message);
  }
}
