import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/server/http/errors";
import { ApplicationStatus } from "@/types";

export interface ScopedApplicationRow {
  id: string;
  job_id: string;
  status: string;
  submitted_at: string | null;
  updated_at: string;
  created_at: string;
  bidder_id: string;
  candidate_profile_id: string;
}

interface AppliedTagRow {
  id: string;
  job_id: string;
  candidate_profile_id: string;
  updated_at: string;
  created_at: string;
  jobs: { organization_id: string } | { organization_id: string }[] | null;
}

interface CaptureBidderRow {
  job_id: string;
  candidate_profile_id: string;
  bidder_id: string;
  captured_at: string;
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function tagKey(jobId: string, profileId: string) {
  return `${jobId}:${profileId}`;
}

export function buildSoleAssigneeByProfile(
  assignments: { candidate_profile_id: string; bidder_id: string }[],
): Map<string, string> {
  const assigneesByProfile = new Map<string, string[]>();
  for (const row of assignments) {
    const list = assigneesByProfile.get(row.candidate_profile_id) ?? [];
    list.push(row.bidder_id);
    assigneesByProfile.set(row.candidate_profile_id, list);
  }

  const sole = new Map<string, string>();
  for (const [profileId, bidderIds] of assigneesByProfile) {
    if (bidderIds.length === 1) {
      sole.set(profileId, bidderIds[0]!);
    }
  }
  return sole;
}

/**
 * Resolve who submitted a job×profile pair when only job_profile_tags exist.
 * Priority: existing application row → latest capture → sole profile assignee.
 */
export function buildBidderIdByJobProfile(
  applications: Pick<ScopedApplicationRow, "job_id" | "candidate_profile_id" | "bidder_id">[],
  captures: CaptureBidderRow[],
): Map<string, string> {
  const result = new Map<string, string>();

  for (const app of applications) {
    result.set(tagKey(app.job_id, app.candidate_profile_id), app.bidder_id);
  }

  const capturesByKey = new Map<string, CaptureBidderRow>();
  for (const capture of captures) {
    const key = tagKey(capture.job_id, capture.candidate_profile_id);
    const existing = capturesByKey.get(key);
    if (
      !existing ||
      new Date(capture.captured_at).getTime() >
        new Date(existing.captured_at).getTime()
    ) {
      capturesByKey.set(key, capture);
    }
  }
  for (const [key, capture] of capturesByKey) {
    if (!result.has(key)) {
      result.set(key, capture.bidder_id);
    }
  }

  return result;
}

export function resolveBidderForJobProfile(
  jobId: string,
  profileId: string,
  bidderByJobProfile: Map<string, string>,
  soleAssigneeByProfile: Map<string, string>,
): string | null {
  const key = tagKey(jobId, profileId);
  return (
    bidderByJobProfile.get(key) ??
    soleAssigneeByProfile.get(profileId) ??
    null
  );
}

function resolveBidderForAppliedTag(
  tag: Pick<AppliedTagRow, "job_id" | "candidate_profile_id">,
  bidderByJobProfile: Map<string, string>,
  soleAssigneeByProfile: Map<string, string>,
): string | null {
  return resolveBidderForJobProfile(
    tag.job_id,
    tag.candidate_profile_id,
    bidderByJobProfile,
    soleAssigneeByProfile,
  );
}

/** Merge pipeline application rows with applied job_profile_tags (real bidder workflow). */
export function mergeAppliedJobTags(
  applications: ScopedApplicationRow[],
  appliedTags: AppliedTagRow[],
  bidderByJobProfile: Map<string, string>,
  soleAssigneeByProfile: Map<string, string>,
  teamBidderIds: Set<string>,
  teamId: string | null,
): ScopedApplicationRow[] {
  const merged = new Map<string, ScopedApplicationRow>();

  for (const app of applications) {
    merged.set(tagKey(app.job_id, app.candidate_profile_id), app);
  }

  for (const tag of appliedTags) {
    const key = tagKey(tag.job_id, tag.candidate_profile_id);
    if (merged.has(key)) continue;

    const bidderId = resolveBidderForAppliedTag(
      tag,
      bidderByJobProfile,
      soleAssigneeByProfile,
    );
    if (!bidderId) continue;
    if (teamId && !teamBidderIds.has(bidderId)) continue;

    merged.set(key, {
      id: `tag:${tag.id}`,
      job_id: tag.job_id,
      candidate_profile_id: tag.candidate_profile_id,
      bidder_id: bidderId,
      status: ApplicationStatus.SUBMITTED,
      submitted_at: null,
      updated_at: tag.updated_at,
      created_at: tag.created_at,
    });
  }

  return [...merged.values()];
}

/** Create or update the applications row when a bidder marks a job as applied. */
export async function recordSubmissionApplication(
  supabase: SupabaseClient,
  params: {
    organizationId: string;
    jobId: string;
    candidateProfileId: string;
    bidderId: string;
  },
): Promise<void> {
  const now = new Date().toISOString();

  const { data: existing, error: fetchError } = await supabase
    .from("applications")
    .select("id, status, submitted_at")
    .eq("organization_id", params.organizationId)
    .eq("job_id", params.jobId)
    .eq("candidate_profile_id", params.candidateProfileId)
    .maybeSingle();

  if (fetchError) throw new ApiError(500, fetchError.message);

  const payload = {
    organization_id: params.organizationId,
    job_id: params.jobId,
    candidate_profile_id: params.candidateProfileId,
    bidder_id: params.bidderId,
    status: ApplicationStatus.SUBMITTED,
    submitted_at:
      existing?.submitted_at && existing.status !== ApplicationStatus.DRAFT
        ? existing.submitted_at
        : now,
  };

  const { error } = await supabase.from("applications").upsert(payload, {
    onConflict: "organization_id,job_id,candidate_profile_id",
  });

  if (error) throw new ApiError(500, error.message);
}

export async function withdrawSubmissionApplication(
  supabase: SupabaseClient,
  params: {
    organizationId: string;
    jobId: string;
    candidateProfileId: string;
  },
): Promise<void> {
  const { data: existing, error: fetchError } = await supabase
    .from("applications")
    .select("id, status")
    .eq("organization_id", params.organizationId)
    .eq("job_id", params.jobId)
    .eq("candidate_profile_id", params.candidateProfileId)
    .maybeSingle();

  if (fetchError) throw new ApiError(500, fetchError.message);
  if (!existing || existing.status === ApplicationStatus.DRAFT) return;

  const { error } = await supabase
    .from("applications")
    .update({ status: ApplicationStatus.WITHDRAWN })
    .eq("id", existing.id);

  if (error) throw new ApiError(500, error.message);
}

export type { AppliedTagRow, CaptureBidderRow };
