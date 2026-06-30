import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeJobLinkStats,
  filterJobLinks,
  paginateJobLinks,
} from "@/modules/job-links/filter-jobs";
import type { JobLinkFilters, JobLinkStats, PaginatedJobLinks } from "@/modules/job-links/types";
import {
  submitApplicationWithResume,
} from "@/server/applications/apply-package";
import {
  recordSubmissionApplication,
  withdrawSubmissionApplication,
} from "@/server/applications/submissions";
import {
  isCouldNotApplyReason,
  type ProfileApplyStatus,
} from "@/modules/job-links/apply-status";
import { EXPLICIT_ELIGIBLE_VALUE } from "@/modules/job-links/skip-reasons/types";
import { syncJobApplyBlockedFlag } from "@/server/jobs/apply-blocked";
import { mapJobRowToJobLink } from "@/server/jobs/mapper";
import { loadApplicatorPoolProfiles, applicatorHasProfileAccess } from "@/server/profiles/bidder-assigned";
import { ApiError } from "@/server/http/errors";
import {
  countProfileApplicationStatus,
  getProfileApplyStatus,
  isJobLinkEligible,
} from "@/modules/job-links/utils";
import { EmploymentType, ProfileStatus, WorkMode } from "@/types";
import type {
  BulkCreateJobsResult,
  BulkDeleteJobsResult,
  CreateJobInput,
  JobApplyContextResponse,
  JobPoolProfile,
  JobPoolResponse,
} from "@/types/jobs-pool";
import type { Database } from "@/types/database";
import { mergeJobSkillOptions } from "@/lib/jobs/job-skills";
import {
  isJobVisibleToExternalBidder,
  type JobAddedByMeta,
} from "@/lib/jobs/job-visibility";
import {
  recordBidderBillableApply,
  removeBidderBillableApply,
} from "@/server/billing/bidder-billable";
import { refreshJobMetadataFromDescription } from "@/server/jobs/refresh-job-metadata";
import { BidderType, UserRole } from "@/types";

type JobRow = Database["public"]["Tables"]["jobs"]["Row"];

interface AddedByProfile {
  id: string;
  name: string;
  role: UserRole;
}

function hashJobUrl(url: string): string {
  return createHash("sha256").update(url.trim().toLowerCase()).digest("hex").slice(0, 32);
}

function mapWorkModeToDb(mode?: WorkMode): Database["public"]["Enums"]["work_mode"] {
  if (mode === WorkMode.ONSITE) return "onsite";
  if (mode === WorkMode.HYBRID) return "hybrid";
  return "remote";
}

function mapEmploymentTypeToDb(
  type?: EmploymentType,
): Database["public"]["Enums"]["employment_type"] {
  if (type === EmploymentType.CONTRACT) return "contract";
  if (type === EmploymentType.PART_TIME) return "part_time";
  return "full_time";
}

async function getUserOrganizationId(
  supabase: SupabaseClient,
  userId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", userId)
    .single();

  if (error || !data?.organization_id) {
    throw new ApiError(500, "Could not resolve organization");
  }

  return data.organization_id;
}

async function loadJobProfileNames(
  supabase: SupabaseClient,
  jobs: JobRow[],
): Promise<Map<string, AddedByProfile>> {
  const ids = [
    ...new Set(
      jobs
        .flatMap((job) => [job.added_by_id, job.apply_blocked_by_id])
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (ids.length === 0) return new Map();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, role")
    .in("id", ids);

  if (error) throw new ApiError(500, error.message);

  const map = new Map<string, AddedByProfile>();
  for (const row of data ?? []) {
    map.set(row.id, {
      id: row.id,
      name: `${row.first_name} ${row.last_name}`.trim(),
      role: row.role as UserRole,
    });
  }

  return map;
}

async function getBidderType(
  supabase: SupabaseClient,
  bidderId: string,
): Promise<BidderType> {
  const { data, error } = await supabase
    .from("profiles")
    .select("bidder_type, role")
    .eq("id", bidderId)
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  if (!data || data.role !== UserRole.BIDDER) {
    return BidderType.INTERNAL;
  }

  return (data.bidder_type as BidderType | null) ?? BidderType.INTERNAL;
}

function filterJobsForExternalBidder(
  jobRows: JobRow[],
  jobLinks: ReturnType<typeof mapJobRowToJobLink>[],
  addedByMap: Map<string, AddedByProfile>,
  viewerId: string,
) {
  const visibleRows: JobRow[] = [];
  const visibleLinks: ReturnType<typeof mapJobRowToJobLink>[] = [];

  for (let index = 0; index < jobRows.length; index += 1) {
    const job = jobRows[index];
    const addedBy: JobAddedByMeta = {
      id: job.added_by_id,
      role: job.added_by_id ? (addedByMap.get(job.added_by_id)?.role ?? null) : null,
    };

    if (!isJobVisibleToExternalBidder(addedBy, viewerId)) {
      continue;
    }

    visibleRows.push(job);
    visibleLinks.push(jobLinks[index]);
  }

  return { jobRows: visibleRows, jobLinks: visibleLinks };
}

async function loadJobPoolData(
  supabase: SupabaseClient,
  options?: { applicatorId?: string; applicatorRole?: UserRole },
) {
  const [jobsResult, tagsResult, appsResult] = await Promise.all([
    supabase.from("jobs").select("*").order("posted_at", { ascending: false }),
    supabase.from("job_profile_tags").select("*"),
    supabase.from("applications").select("job_id, candidate_profile_id, status"),
  ]);

  if (jobsResult.error) throw new ApiError(500, jobsResult.error.message);
  if (tagsResult.error) throw new ApiError(500, tagsResult.error.message);
  if (appsResult.error) throw new ApiError(500, appsResult.error.message);

  const profiles: JobPoolProfile[] =
    options?.applicatorId && options?.applicatorRole
      ? await loadApplicatorPoolProfiles(
          supabase,
          options.applicatorId,
          options.applicatorRole,
        )
      : await (async () => {
          const { data, error } = await supabase
            .from("candidate_profiles")
            .select("id, display_name, title, status")
            .neq("status", "archived")
            .order("display_name");

          if (error) throw new ApiError(500, error.message);

          return (data ?? []).map((row) => ({
            id: row.id,
            displayName: row.display_name,
            title: row.title,
            status: row.status as ProfileStatus,
          }));
        })();

  const activeProfileIds = profiles
    .filter((profile) => profile.status === ProfileStatus.ACTIVE)
    .map((profile) => profile.id);

  const jobRows = (jobsResult.data ?? []) as JobRow[];
  const profileNameMap = await loadJobProfileNames(supabase, jobRows);

  const jobLinks = jobRows.map((job) => {
    const addedBy = job.added_by_id ? profileNameMap.get(job.added_by_id) : undefined;
    const blockedBy = job.apply_blocked_by_id
      ? profileNameMap.get(job.apply_blocked_by_id)
      : undefined;
    return mapJobRowToJobLink(
      job,
      activeProfileIds,
      tagsResult.data ?? [],
      appsResult.data ?? [],
      addedBy?.name,
      blockedBy?.name,
    );
  });

  return { jobLinks, profiles, jobRows, addedByMap: profileNameMap };
}

async function loadOrganizationJobSkills(supabase: SupabaseClient): Promise<string[]> {
  const { data, error } = await supabase
    .from("candidate_profiles")
    .select("skills")
    .neq("status", "archived");

  if (error) throw new ApiError(500, error.message);

  const orgSkills = (data ?? []).flatMap((row) => row.skills ?? []);
  return mergeJobSkillOptions(orgSkills);
}

function buildJobPoolResponse(
  jobLinks: ReturnType<typeof mapJobRowToJobLink>[],
  profiles: JobPoolProfile[],
  filters: JobLinkFilters,
  page: number,
  limit: number,
  skills: string[],
): JobPoolResponse {
  const jobsForCounts = filterJobLinks(jobLinks, {
    ...filters,
    eligibility: "all",
  });

  const poolCounts = {
    all: jobsForCounts.length,
    eligible: jobsForCounts.filter(isJobLinkEligible).length,
    skipped: jobsForCounts.length - jobsForCounts.filter(isJobLinkEligible).length,
  };

  const profileView =
    filters.profileId && filters.profileId !== "all" ? filters.profileId : null;

  const profileCounts = profileView
    ? countProfileApplicationStatus(jobsForCounts, profileView)
    : undefined;

  const filtered = filterJobLinks(jobLinks, filters);
  const jobs = paginateJobLinks(filtered, page, limit);
  const stats = computeJobLinkStats(jobsForCounts, { profileId: profileView });
  const filterSkills = mergeJobSkillOptions([
    ...skills,
    ...jobLinks.flatMap((job) => job.techStack),
  ]);

  return {
    jobs,
    stats,
    poolCounts,
    profileCounts,
    profiles,
    skills: filterSkills,
  };
}

export async function listJobPool(
  supabase: SupabaseClient,
  filters: JobLinkFilters,
  page: number,
  limit: number,
): Promise<JobPoolResponse> {
  const [{ jobLinks, profiles }, skills] = await Promise.all([
    loadJobPoolData(supabase),
    loadOrganizationJobSkills(supabase),
  ]);
  return buildJobPoolResponse(jobLinks, profiles, filters, page, limit, skills);
}

export async function listBidderJobPool(
  supabase: SupabaseClient,
  applicatorId: string,
  applicatorRole: UserRole,
  filters: JobLinkFilters,
  page: number,
  limit: number,
): Promise<JobPoolResponse> {
  const bidderType = await getBidderType(supabase, applicatorId);
  const [{ jobLinks, profiles, jobRows, addedByMap }, skills] = await Promise.all([
    loadJobPoolData(supabase, { applicatorId, applicatorRole }),
    loadOrganizationJobSkills(supabase),
  ]);

  const visible =
    bidderType === BidderType.EXTERNAL
      ? filterJobsForExternalBidder(jobRows, jobLinks, addedByMap, applicatorId)
      : { jobLinks, jobRows };

  const poolFilters: JobLinkFilters = {
    ...filters,
    viewerBidderId:
      bidderType === BidderType.EXTERNAL ? applicatorId : filters.viewerBidderId,
  };

  return buildJobPoolResponse(
    visible.jobLinks,
    profiles,
    poolFilters,
    page,
    limit,
    skills,
  );
}

export async function getBidderJobApplyContext(
  supabase: SupabaseClient,
  applicatorId: string,
  applicatorRole: UserRole,
  jobId: string,
  profileId: string,
): Promise<JobApplyContextResponse> {
  const assigned = await applicatorHasProfileAccess(
    supabase,
    applicatorId,
    applicatorRole,
    profileId,
  );
  if (!assigned) {
    throw new ApiError(403, "This profile is not assigned to you");
  }

  const profiles = await loadApplicatorPoolProfiles(
    supabase,
    applicatorId,
    applicatorRole,
  );
  if (!profiles.some((profile) => profile.id === profileId)) {
    throw new ApiError(403, "Profile not found");
  }

  const activeProfileIds = profiles
    .filter((profile) => profile.status === ProfileStatus.ACTIVE)
    .map((profile) => profile.id);

  const [jobResult, tagsResult, appsResult, applicationResult] = await Promise.all([
    supabase.from("jobs").select("*").eq("id", jobId).maybeSingle(),
    supabase.from("job_profile_tags").select("*").eq("job_id", jobId),
    supabase
      .from("applications")
      .select("job_id, candidate_profile_id, status")
      .eq("job_id", jobId),
    supabase
      .from("applications")
      .select("job_description_snapshot")
      .eq("job_id", jobId)
      .eq("candidate_profile_id", profileId)
      .maybeSingle(),
  ]);

  if (jobResult.error) throw new ApiError(500, jobResult.error.message);
  if (tagsResult.error) throw new ApiError(500, tagsResult.error.message);
  if (appsResult.error) throw new ApiError(500, appsResult.error.message);
  if (applicationResult.error) throw new ApiError(500, applicationResult.error.message);

  if (!jobResult.data) {
    throw new ApiError(404, "Job not found");
  }

  const jobRow = jobResult.data as JobRow;
  const profileNameMap = await loadJobProfileNames(supabase, [jobRow]);
  const bidderType = await getBidderType(supabase, applicatorId);

  if (bidderType === BidderType.EXTERNAL) {
    const addedBy: JobAddedByMeta = {
      id: jobRow.added_by_id,
      role: jobRow.added_by_id
        ? (profileNameMap.get(jobRow.added_by_id)?.role ?? null)
        : null,
    };
    if (!isJobVisibleToExternalBidder(addedBy, applicatorId)) {
      throw new ApiError(403, "This job link is not available to you");
    }
  }

  const addedByName = jobRow.added_by_id
    ? profileNameMap.get(jobRow.added_by_id)?.name
    : undefined;
  const applyBlockedByName = jobRow.apply_blocked_by_id
    ? profileNameMap.get(jobRow.apply_blocked_by_id)?.name
    : undefined;

  const job = mapJobRowToJobLink(
    jobRow,
    activeProfileIds,
    tagsResult.data ?? [],
    appsResult.data ?? [],
    addedByName,
    applyBlockedByName,
  );

  const savedJobDescription =
    applicationResult.data?.job_description_snapshot?.trim() || null;

  return {
    job,
    profiles,
    profileId,
    applyStatus: getProfileApplyStatus(job, profileId),
    savedJobDescription,
  };
}

export async function bidderHasProfileAssignment(
  supabase: SupabaseClient,
  bidderId: string,
  profileId: string,
): Promise<boolean> {
  return applicatorHasProfileAccess(
    supabase,
    bidderId,
    UserRole.BIDDER,
    profileId,
  );
}

export async function updateJobSkipReason(
  supabase: SupabaseClient,
  jobId: string,
  skipReason: string | null,
): Promise<void> {
  const { error } = await supabase
    .from("jobs")
    .update({ skip_reason: skipReason })
    .eq("id", jobId);

  if (error) {
    throw new ApiError(500, error.message);
  }
}

export async function updateJobProfileTag(
  supabase: SupabaseClient,
  jobId: string,
  profileId: string,
  bidderId: string,
  input: {
    applied?: boolean;
    skipReason?: string | null;
    applyStatus?: ProfileApplyStatus;
    failureReason?: string | null;
    applyPackage?: {
      jobDescription: string;
      downloadId?: string;
      resumePdfBase64?: string;
      resumeFileName: string;
      resumeLabel: string;
    };
  },
): Promise<void> {
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("organization_id")
    .eq("id", jobId)
    .single();

  if (jobError || !job?.organization_id) {
    throw new ApiError(500, jobError?.message ?? "Job not found");
  }

  const { data: existing, error: fetchError } = await supabase
    .from("job_profile_tags")
    .select("id, applied, skip_reason")
    .eq("job_id", jobId)
    .eq("candidate_profile_id", profileId)
    .maybeSingle();

  if (fetchError) {
    throw new ApiError(500, fetchError.message);
  }

  let nextApplied: boolean;
  let nextSkipReason: string | null;

  if (input.applyStatus) {
    if (input.applyStatus === "applied") {
      nextApplied = true;
      nextSkipReason = null;
    } else if (input.applyStatus === "could_not_apply") {
      const reason = input.failureReason ?? input.skipReason ?? null;
      if (!isCouldNotApplyReason(reason)) {
        throw new ApiError(400, "A failure reason is required when marking couldn't apply");
      }
      nextApplied = false;
      nextSkipReason = reason;
    } else {
      nextApplied = false;
      nextSkipReason =
        input.skipReason !== undefined
          ? input.skipReason
          : input.failureReason === null
            ? null
            : (existing?.skip_reason === EXPLICIT_ELIGIBLE_VALUE
                ? EXPLICIT_ELIGIBLE_VALUE
                : null);
    }
  } else {
    nextApplied = input.applied ?? existing?.applied ?? false;
    nextSkipReason =
      input.skipReason !== undefined ? input.skipReason : (existing?.skip_reason ?? null);
    if (nextApplied) {
      nextSkipReason = null;
    } else if (
      input.skipReason === undefined &&
      isCouldNotApplyReason(existing?.skip_reason) &&
      input.applied === false
    ) {
      nextSkipReason = existing?.skip_reason ?? null;
    }
  }

  if (existing) {
    const { error } = await supabase
      .from("job_profile_tags")
      .update({ applied: nextApplied, skip_reason: nextSkipReason })
      .eq("id", existing.id);

    if (error) throw new ApiError(500, error.message);
  } else {
    const { error } = await supabase.from("job_profile_tags").insert({
      job_id: jobId,
      candidate_profile_id: profileId,
      applied: nextApplied,
      skip_reason: nextSkipReason,
    });

    if (error) throw new ApiError(500, error.message);
  }

  await syncJobApplyBlockedFlag(supabase, jobId, bidderId);

  if (nextApplied) {
    if (input.applyPackage) {
      await submitApplicationWithResume(supabase, {
        organizationId: job.organization_id,
        jobId,
        candidateProfileId: profileId,
        bidderId,
        jobDescriptionSnapshot: input.applyPackage.jobDescription,
        downloadId: input.applyPackage.downloadId,
        resumePdfBase64: input.applyPackage.resumePdfBase64,
        resumeFileName: input.applyPackage.resumeFileName,
        resumeLabel: input.applyPackage.resumeLabel,
      });
      await refreshJobMetadataFromDescription(
        supabase,
        jobId,
        input.applyPackage.jobDescription,
      );
    } else {
      await recordSubmissionApplication(supabase, {
        organizationId: job.organization_id,
        jobId,
        candidateProfileId: profileId,
        bidderId,
      });
    }

    await recordBidderBillableApply(supabase, {
      organizationId: job.organization_id,
      bidderId,
      jobId,
      candidateProfileId: profileId,
    });
    return;
  }

  if (existing?.applied || input.applied === false || input.applyStatus === "not_explored" || input.applyStatus === "could_not_apply") {
    await withdrawSubmissionApplication(supabase, {
      organizationId: job.organization_id,
      jobId,
      candidateProfileId: profileId,
    });
    await removeBidderBillableApply(supabase, {
      bidderId,
      jobId,
      candidateProfileId: profileId,
    });
  }
}

export async function createManualJob(
  supabase: SupabaseClient,
  userId: string,
  input: CreateJobInput,
): Promise<JobRow> {
  const organizationId = await getUserOrganizationId(supabase, userId);
  const url = input.url.trim();
  const title = input.title.trim();
  const company = input.company.trim();

  if (!title || !company || !url) {
    throw new ApiError(400, "Title, company, and URL are required");
  }

  const now = new Date().toISOString();
  const postedAt = input.postedAt ?? now;
  const scrapedAt = input.postedAt ?? now;

  const { data, error } = await supabase
    .from("jobs")
    .insert({
      organization_id: organizationId,
      source_type: "manual",
      url,
      url_hash: hashJobUrl(url),
      title,
      company,
      location: input.location?.trim() || "Remote",
      work_mode: mapWorkModeToDb(input.workMode),
      employment_type: mapEmploymentTypeToDb(input.employmentType),
      description: input.description?.trim() || null,
      status: "available",
      posted_at: postedAt,
      scraped_at: scrapedAt,
      tech_stack: input.techStack?.length ? input.techStack : [],
      added_by_id: userId,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new ApiError(409, "A job with this URL already exists");
    }
    throw new ApiError(500, error.message);
  }

  return data as JobRow;
}

function normalizeSkillTags(skills: string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const skill of skills) {
    const trimmed = skill.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(trimmed);
  }

  return normalized;
}

/** Add skill tags to an existing job with the same URL (multi-skill targeting). */
async function mergeSkillsOntoExistingJob(
  supabase: SupabaseClient,
  organizationId: string,
  url: string,
  newSkills: string[],
): Promise<"merged" | "unchanged" | "not_found"> {
  const skillsToAdd = normalizeSkillTags(newSkills);
  if (skillsToAdd.length === 0) return "unchanged";

  const { data: existing, error } = await supabase
    .from("jobs")
    .select("id, tech_stack")
    .eq("organization_id", organizationId)
    .eq("url_hash", hashJobUrl(url))
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  if (!existing) return "not_found";

  const current: string[] = existing.tech_stack ?? [];
  const additions = skillsToAdd.filter(
    (skill) => !current.some((tag: string) => tag.toLowerCase() === skill.toLowerCase()),
  );

  if (additions.length === 0) return "unchanged";

  const { error: updateError } = await supabase
    .from("jobs")
    .update({ tech_stack: [...current, ...additions] })
    .eq("id", existing.id);

  if (updateError) throw new ApiError(500, updateError.message);
  return "merged";
}

export async function createBulkManualJobs(
  supabase: SupabaseClient,
  userId: string,
  inputs: CreateJobInput[],
): Promise<BulkCreateJobsResult> {
  if (inputs.length === 0) {
    throw new ApiError(400, "No valid job links found to import");
  }

  const organizationId = await getUserOrganizationId(supabase, userId);

  const result: BulkCreateJobsResult = {
    created: 0,
    updated: 0,
    skipped: 0,
    failed: [],
  };

  for (const input of inputs) {
    try {
      await createManualJob(supabase, userId, input);
      result.created++;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        try {
          const mergeResult = await mergeSkillsOntoExistingJob(
            supabase,
            organizationId,
            input.url,
            input.techStack ?? [],
          );
          if (mergeResult === "merged") {
            result.updated++;
          } else {
            result.skipped++;
          }
        } catch (mergeError) {
          const message =
            mergeError instanceof ApiError
              ? mergeError.message
              : mergeError instanceof Error
                ? mergeError.message
                : "Could not update existing job";
          result.failed.push({ url: input.url, reason: message });
        }
        continue;
      }

      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Could not create job";

      result.failed.push({ url: input.url, reason: message });
    }
  }

  if (result.created === 0 && result.updated === 0 && result.failed.length > 0) {
    throw new ApiError(400, result.failed[0]?.reason ?? "Could not import jobs");
  }

  return result;
}

async function cleanupJobDependencies(
  service: SupabaseClient,
  jobId: string,
): Promise<void> {
  const { data: applications, error: appsQueryError } = await service
    .from("applications")
    .select("id")
    .eq("job_id", jobId);

  if (appsQueryError) throw appsQueryError;

  const applicationIds = (applications ?? []).map((row) => row.id);

  if (applicationIds.length > 0) {
    const { error: interviewsError } = await service
      .from("interviews")
      .delete()
      .in("application_id", applicationIds);
    if (interviewsError) throw interviewsError;

    const { error: notesError } = await service
      .from("application_notes")
      .delete()
      .in("application_id", applicationIds);
    if (notesError) throw notesError;

    const { error: historyError } = await service
      .from("application_status_history")
      .delete()
      .in("application_id", applicationIds);
    if (historyError) throw historyError;

    const { error: appsError } = await service
      .from("applications")
      .delete()
      .eq("job_id", jobId);
    if (appsError) throw appsError;
  }
}

export async function deleteJob(
  service: SupabaseClient,
  organizationId: string,
  jobId: string,
): Promise<void> {
  const { data: job, error: fetchError } = await service
    .from("jobs")
    .select("id, organization_id")
    .eq("id", jobId)
    .maybeSingle();

  if (fetchError) throw new ApiError(500, fetchError.message);
  if (!job) throw new ApiError(404, "Job not found");
  if (job.organization_id !== organizationId) {
    throw new ApiError(403, "Forbidden");
  }

  try {
    await cleanupJobDependencies(service, jobId);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove linked records";
    throw new ApiError(409, message);
  }

  const { error: deleteError } = await service.from("jobs").delete().eq("id", jobId);
  if (deleteError) {
    throw new ApiError(500, deleteError.message);
  }
}

export async function deleteJobs(
  service: SupabaseClient,
  organizationId: string,
  jobIds: string[],
): Promise<BulkDeleteJobsResult> {
  const uniqueIds = [...new Set(jobIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    throw new ApiError(400, "No job IDs provided");
  }

  const result: BulkDeleteJobsResult = {
    deleted: 0,
    failed: [],
  };

  for (const jobId of uniqueIds) {
    try {
      await deleteJob(service, organizationId, jobId);
      result.deleted++;
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Could not delete job";
      result.failed.push({ id: jobId, reason: message });
    }
  }

  if (result.deleted === 0 && result.failed.length > 0) {
    throw new ApiError(400, result.failed[0]?.reason ?? "Could not delete jobs");
  }

  return result;
}
