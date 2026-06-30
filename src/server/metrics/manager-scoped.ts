import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeInterviewRate,
  inDashboardRange,
  resolveDashboardBounds,
  type DashboardDateRange,
} from "@/lib/dashboard/date-range";
import { isActiveApplicationStatus } from "@/lib/team-applications/utils";
import { ApiError } from "@/server/http/errors";
import {
  buildBidderIdByJobProfile,
  buildSoleAssigneeByProfile,
  mergeAppliedJobTags,
  resolveBidderForJobProfile,
  type AppliedTagRow,
  type CaptureBidderRow,
  type ScopedApplicationRow,
} from "@/server/applications/submissions";
import { deriveProfileApplyStatus } from "@/modules/job-links/apply-status";
import type { JobPoolStatusCounts, BidderAssignedProfile } from "@/types/dashboard";
import {
  ApplicationStatus,
  InterviewOutcome,
  InterviewStatus,
  UserRole,
} from "@/types";

export type { ScopedApplicationRow } from "@/server/applications/submissions";

export interface ScopedInterviewRow {
  id: string;
  application_id: string;
  status: string;
  outcome: string;
  scheduled_at: string;
  caller_id: string | null;
}

export interface ScopedCandidateProfileRow {
  id: string;
  display_name: string;
  title: string;
  status: string;
}

export interface ScopedAssignmentRow {
  candidate_profile_id: string;
  bidder_id: string;
}

export interface ScopedMemberRow {
  id: string;
  first_name: string;
  last_name: string;
  team_id: string | null;
  organization_id: string;
}

export interface ManagerScopedMetrics {
  periodLabel: string;
  start: Date;
  end: Date;
  appsInRange: ScopedApplicationRow[];
  interviewsInRange: ScopedInterviewRow[];
  uniqueJobsApplied: number;
  activeProfiles: ScopedCandidateProfileRow[];
  /** Bench profiles to show in performance tables (assigned + any with period activity). */
  profilePerformanceProfiles: ScopedCandidateProfileRow[];
  assignmentRows: ScopedAssignmentRow[];
  bidders: ScopedMemberRow[];
  callers: ScopedMemberRow[];
  bidderNameById: Map<string, string>;
  /** All application rows (any status) for interview ↔ submission matching */
  applicationRows: ScopedApplicationRow[];
  bidderJobPoolStatus: Map<string, JobPoolStatusCounts>;
  bidderAssignedProfiles: Map<string, BidderAssignedProfile[]>;
}

interface PoolTagRow {
  job_id: string;
  candidate_profile_id: string;
  applied: boolean;
  skip_reason: string | null;
  updated_at: string;
  created_at: string;
}

function poolTagActivityAt(tag: Pick<PoolTagRow, "updated_at" | "created_at">): string {
  return tag.updated_at ?? tag.created_at;
}

/** Job pool actions a bidder took during the selected reporting period. */
export function countBidderPeriodPoolStatus(
  bidderId: string,
  profileIds: string[],
  start: Date,
  end: Date,
  appsInRange: ScopedApplicationRow[],
  tags: PoolTagRow[],
  captures: CaptureBidderRow[],
  bidderByJobProfile: Map<string, string>,
  soleAssigneeByProfile: Map<string, string>,
): JobPoolStatusCounts {
  if (profileIds.length === 0) {
    return { all: 0, applied: 0, not_explored: 0, could_not_apply: 0 };
  }

  const profileIdSet = new Set(profileIds);
  const statusByJobProfile = new Map<string, ReturnType<typeof deriveProfileApplyStatus>>();

  for (const app of appsInRange) {
    if (app.bidder_id !== bidderId) continue;
    if (!profileIdSet.has(app.candidate_profile_id)) continue;
    statusByJobProfile.set(submissionKey(app), "applied");
  }

  for (const tag of tags) {
    if (!profileIdSet.has(tag.candidate_profile_id)) continue;
    if (!inDashboardRange(poolTagActivityAt(tag), start, end)) continue;

    const key = submissionKey(tag);
    if (statusByJobProfile.has(key)) continue;

    const tagBidder = resolveBidderForJobProfile(
      tag.job_id,
      tag.candidate_profile_id,
      bidderByJobProfile,
      soleAssigneeByProfile,
    );
    if (tagBidder !== bidderId) continue;

    statusByJobProfile.set(key, deriveProfileApplyStatus(tag.applied, tag.skip_reason));
  }

  for (const capture of captures) {
    if (capture.bidder_id !== bidderId) continue;
    if (!profileIdSet.has(capture.candidate_profile_id)) continue;
    if (!inDashboardRange(capture.captured_at, start, end)) continue;

    const key = submissionKey(capture);
    if (statusByJobProfile.has(key)) continue;
    statusByJobProfile.set(key, "not_explored");
  }

  let applied = 0;
  let not_explored = 0;
  let could_not_apply = 0;

  for (const status of statusByJobProfile.values()) {
    if (status === "applied") applied += 1;
    else if (status === "could_not_apply") could_not_apply += 1;
    else not_explored += 1;
  }

  return {
    all: statusByJobProfile.size,
    applied,
    not_explored,
    could_not_apply,
  };
}

export function submissionKey(
  app: Pick<ScopedApplicationRow, "job_id" | "candidate_profile_id">,
): string {
  return `${app.job_id}:${app.candidate_profile_id}`;
}

export function interviewBelongsToSubmission(
  interview: ScopedInterviewRow,
  submission: Pick<ScopedApplicationRow, "job_id" | "candidate_profile_id">,
  applicationRows: ScopedApplicationRow[],
): boolean {
  const linked = applicationRows.find((row) => row.id === interview.application_id);
  if (!linked) return false;
  return submissionKey(linked) === submissionKey(submission);
}

export function fullMemberName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

/** Prefer submitted_at; fall back to updated_at / created_at for legacy rows. */
export function applicationSubmittedAt(
  app: Pick<ScopedApplicationRow, "submitted_at" | "updated_at" | "created_at">,
): string {
  return app.submitted_at ?? app.updated_at ?? app.created_at;
}

export function mapApplicationStatus(status: string): ApplicationStatus {
  switch (status) {
    case "draft":
      return ApplicationStatus.DRAFT;
    case "submitted":
      return ApplicationStatus.SUBMITTED;
    case "recruiter_replied":
      return ApplicationStatus.RECRUITER_REPLIED;
    case "interview_scheduled":
      return ApplicationStatus.INTERVIEW_SCHEDULED;
    case "interview_done":
      return ApplicationStatus.INTERVIEW_DONE;
    case "won":
      return ApplicationStatus.WON;
    case "lost":
      return ApplicationStatus.LOST;
    case "withdrawn":
      return ApplicationStatus.WITHDRAWN;
    default:
      return ApplicationStatus.SUBMITTED;
  }
}

/**
 * Load manager-scoped applications and interviews for a period.
 *
 * Counting rules (agency standard):
 * - One application row = one profile submitted to one job (unique per org+job+profile).
 * - Multiple bidders on the same job each count separately when they use different profiles.
 * - Interview index = interviews in period (linked to apps submitted in period) ÷ applications in period.
 */
export async function loadManagerScopedMetrics(
  supabase: SupabaseClient,
  teamId: string | null,
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
): Promise<ManagerScopedMetrics> {
  const { start, end, label } = resolveDashboardBounds(range, customFrom, customTo);

  let bidderQuery = supabase
    .from("profiles")
    .select("id, first_name, last_name, team_id, organization_id")
    .eq("role", UserRole.BIDDER)
    .eq("status", "active")
    .order("first_name");

  let callerQuery = supabase
    .from("profiles")
    .select("id, first_name, last_name, team_id")
    .eq("role", UserRole.CALLER)
    .eq("status", "active")
    .order("first_name");

  if (teamId) {
    bidderQuery = bidderQuery.eq("team_id", teamId);
    callerQuery = callerQuery.eq("team_id", teamId);
  }

  const { data: bidders, error: biddersError } = await bidderQuery;
  if (biddersError) throw new ApiError(500, biddersError.message);

  const bidderRows = (bidders ?? []) as ScopedMemberRow[];
  const teamBidderIds = new Set(bidderRows.map((bidder) => bidder.id));

  let assignmentQuery = supabase
    .from("profile_bidder_assignments")
    .select("candidate_profile_id, bidder_id");

  if (teamId && teamBidderIds.size > 0) {
    assignmentQuery = assignmentQuery.in("bidder_id", [...teamBidderIds]);
  }

  const [
    { data: callers, error: callersError },
    { data: candidateProfiles, error: profilesError },
    { data: assignments, error: assignmentsError },
    { data: applications, error: appsError },
    { data: appliedTags, error: tagsError },
    { data: jobProfileTags, error: jobProfileTagsError },
    { data: captures, error: capturesError },
    { data: interviews, error: interviewsError },
  ] = await Promise.all([
    callerQuery,
    supabase
      .from("candidate_profiles")
      .select("id, display_name, title, status")
      .neq("status", "archived")
      .order("display_name"),
    assignmentQuery,
    supabase
      .from("applications")
      .select(
        `
        id,
        job_id,
        status,
        submitted_at,
        updated_at,
        created_at,
        bidder_id,
        candidate_profile_id
      `,
      ),
    supabase
      .from("job_profile_tags")
      .select(
        `
        id,
        job_id,
        candidate_profile_id,
        updated_at,
        created_at,
        jobs!inner ( organization_id )
      `,
      )
      .eq("applied", true),
    supabase.from("job_profile_tags").select("*"),
    supabase
      .from("application_captures")
      .select("job_id, candidate_profile_id, bidder_id, captured_at"),
    supabase.from("interviews").select(
      "id, application_id, status, outcome, scheduled_at, caller_id",
    ),
  ]);

  if (callersError) throw new ApiError(500, callersError.message);
  if (profilesError) throw new ApiError(500, profilesError.message);
  if (assignmentsError) throw new ApiError(500, assignmentsError.message);
  if (appsError) throw new ApiError(500, appsError.message);
  if (tagsError) throw new ApiError(500, tagsError.message);
  if (jobProfileTagsError) throw new ApiError(500, jobProfileTagsError.message);
  if (capturesError) throw new ApiError(500, capturesError.message);
  if (interviewsError) throw new ApiError(500, interviewsError.message);

  const applicationRows = (applications ?? []) as ScopedApplicationRow[];
  const appliedTagRows = (appliedTags ?? []) as AppliedTagRow[];
  const captureRows = (captures ?? []) as CaptureBidderRow[];

  const assignmentRows = (assignments ?? []) as ScopedAssignmentRow[];
  const assignedProfileIds = new Set(
    assignmentRows.map((row) => row.candidate_profile_id),
  );

  const allProfiles = (candidateProfiles ?? []) as ScopedCandidateProfileRow[];
  const activeProfiles = allProfiles.filter(
    (profile) =>
      profile.status === "active" && assignedProfileIds.has(profile.id),
  );

  const bidderNameById = new Map(
    bidderRows.map((bidder) => [
      bidder.id,
      fullMemberName(bidder.first_name, bidder.last_name),
    ]),
  );

  const soleAssigneeByProfile = buildSoleAssigneeByProfile(assignmentRows);
  const bidderByJobProfile = buildBidderIdByJobProfile(
    applicationRows,
    captureRows,
  );

  const mergedApplications = mergeAppliedJobTags(
    applicationRows,
    appliedTagRows,
    bidderByJobProfile,
    soleAssigneeByProfile,
    teamBidderIds,
    teamId,
  );

  const mergedKeys = new Set(mergedApplications.map((app) => submissionKey(app)));

  // Scope by bidder team membership (same as team-applications).
  const scopedApps = mergedApplications.filter((app) => {
    if (
      app.status === ApplicationStatus.DRAFT ||
      app.status === ApplicationStatus.WITHDRAWN
    ) {
      return false;
    }
    if (teamId) return teamBidderIds.has(app.bidder_id);
    return true;
  });

  const appsInRange = scopedApps.filter((app) =>
    inDashboardRange(applicationSubmittedAt(app), start, end),
  );
  const appsInRangeKeys = new Set(appsInRange.map((app) => submissionKey(app)));

  const scopedInterviews = ((interviews ?? []) as ScopedInterviewRow[]).filter(
    (interview) => {
      const app = applicationRows.find((row) => row.id === interview.application_id);
      if (!app) return false;
      if (!mergedKeys.has(submissionKey(app))) return false;
      if (teamId && !teamBidderIds.has(app.bidder_id)) return false;
      return true;
    },
  );

  const interviewsInRange = scopedInterviews.filter(
    (interview) => {
      const app = applicationRows.find((row) => row.id === interview.application_id);
      if (!app) return false;
      return (
        inDashboardRange(interview.scheduled_at, start, end) &&
        appsInRangeKeys.has(submissionKey(app)) &&
        interview.status !== InterviewStatus.CANCELLED
      );
    },
  );

  const uniqueJobsApplied = new Set(appsInRange.map((app) => app.job_id)).size;

  const profileIdsForPerformance = new Set([
    ...activeProfiles.map((profile) => profile.id),
    ...appsInRange.map((app) => app.candidate_profile_id),
  ]);
  const profilePerformanceProfiles = allProfiles.filter((profile) =>
    profileIdsForPerformance.has(profile.id),
  );

  const poolTagRows = (jobProfileTags ?? []) as PoolTagRow[];

  const activeProfileIdSet = new Set(
    allProfiles
      .filter((profile) => profile.status === "active")
      .map((profile) => profile.id),
  );

  const profileIdsByBidder = new Map<string, string[]>();
  const bidderAssignedProfiles = new Map<string, BidderAssignedProfile[]>();
  const profileInfoById = new Map(
    allProfiles.map((profile) => [
      profile.id,
      { profileName: profile.display_name, title: profile.title },
    ]),
  );

  for (const row of assignmentRows) {
    if (!activeProfileIdSet.has(row.candidate_profile_id)) continue;

    const list = profileIdsByBidder.get(row.bidder_id) ?? [];
    if (!list.includes(row.candidate_profile_id)) {
      list.push(row.candidate_profile_id);
      profileIdsByBidder.set(row.bidder_id, list);
    }

    const profileInfo = profileInfoById.get(row.candidate_profile_id);
    if (!profileInfo) continue;

    const assigned = bidderAssignedProfiles.get(row.bidder_id) ?? [];
    if (!assigned.some((entry) => entry.profileId === row.candidate_profile_id)) {
      assigned.push({
        profileId: row.candidate_profile_id,
        profileName: profileInfo.profileName,
        title: profileInfo.title,
      });
      bidderAssignedProfiles.set(row.bidder_id, assigned);
    }
  }

  const bidderJobPoolStatus = new Map<string, JobPoolStatusCounts>();
  for (const bidder of bidderRows) {
    const profileIds = (profileIdsByBidder.get(bidder.id) ?? []).filter((profileId) =>
      activeProfileIdSet.has(profileId),
    );
    bidderJobPoolStatus.set(
      bidder.id,
      countBidderPeriodPoolStatus(
        bidder.id,
        profileIds,
        start,
        end,
        appsInRange,
        poolTagRows,
        captureRows,
        bidderByJobProfile,
        soleAssigneeByProfile,
      ),
    );
  }

  return {
    periodLabel: label,
    start,
    end,
    appsInRange,
    interviewsInRange,
    uniqueJobsApplied,
    activeProfiles,
    profilePerformanceProfiles,
    assignmentRows,
    bidders: bidderRows,
    callers: (callers ?? []) as ScopedMemberRow[],
    bidderNameById,
    applicationRows,
    bidderJobPoolStatus,
    bidderAssignedProfiles,
  };
}

export function buildBidderPerformanceRows(
  data: Pick<
    ManagerScopedMetrics,
    | "appsInRange"
    | "interviewsInRange"
    | "bidders"
    | "applicationRows"
    | "bidderJobPoolStatus"
    | "bidderAssignedProfiles"
  >,
) {
  const emptyPoolStatus = (): JobPoolStatusCounts => ({
    all: 0,
    applied: 0,
    not_explored: 0,
    could_not_apply: 0,
  });

  return data.bidders.map((bidder) => {
    const apps = data.appsInRange.filter((app) => app.bidder_id === bidder.id);
    const bidderInterviews = data.interviewsInRange.filter((interview) =>
      apps.some((app) =>
        interviewBelongsToSubmission(interview, app, data.applicationRows),
      ),
    );
    const uniqueJobs = new Set(apps.map((app) => app.job_id)).size;
    const jobPoolStatus =
      data.bidderJobPoolStatus.get(bidder.id) ?? emptyPoolStatus();
    const assignedProfiles = data.bidderAssignedProfiles.get(bidder.id) ?? [];

    return {
      bidderId: bidder.id,
      name: fullMemberName(bidder.first_name, bidder.last_name),
      assignedProfiles,
      applications: apps.length,
      uniqueJobs,
      jobPoolStatus,
      active: apps.filter((app) =>
        isActiveApplicationStatus(mapApplicationStatus(app.status)),
      ).length,
      interviews: bidderInterviews.length,
      wins: apps.filter(
        (app) => mapApplicationStatus(app.status) === ApplicationStatus.WON,
      ).length,
      interviewRate: computeInterviewRate(apps.length, bidderInterviews.length),
    };
  });
}

export function buildCallerPerformanceRows(
  data: Pick<ManagerScopedMetrics, "interviewsInRange" | "callers">,
) {
  return data.callers.map((caller) => {
    const callerInterviews = data.interviewsInRange.filter(
      (interview) => interview.caller_id === caller.id,
    );
    const completed = callerInterviews.filter(
      (interview) => interview.status === InterviewStatus.COMPLETED,
    );
    const passed = completed.filter(
      (interview) =>
        interview.outcome === InterviewOutcome.PASSED ||
        interview.outcome === InterviewOutcome.NEXT_ROUND,
    );

    return {
      callerId: caller.id,
      name: fullMemberName(caller.first_name, caller.last_name),
      scheduled: callerInterviews.filter(
        (interview) => interview.status === InterviewStatus.SCHEDULED,
      ).length,
      completed: completed.length,
      passRate:
        completed.length === 0
          ? 0
          : Math.round((passed.length / completed.length) * 100),
      pendingOutcomes: callerInterviews.filter(
        (interview) => interview.outcome === InterviewOutcome.PENDING,
      ).length,
    };
  });
}

export { computeInterviewRate };
