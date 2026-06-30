import type { SupabaseClient } from "@supabase/supabase-js";
import type { DashboardDateRange } from "@/lib/dashboard/date-range";
import {
  buildBidderPerformanceRows,
  buildCallerPerformanceRows,
  computeInterviewRate,
  interviewBelongsToSubmission,
  loadManagerScopedMetrics,
  mapApplicationStatus,
} from "@/server/metrics/manager-scoped";
import type { ManagerDashboardMetrics } from "@/types/dashboard";
import {
  ApplicationStatus,
  InterviewOutcome,
  InterviewStatus,
} from "@/types";

export async function getManagerDashboardMetrics(
  supabase: SupabaseClient,
  teamId: string | null,
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
): Promise<ManagerDashboardMetrics> {
  const data = await loadManagerScopedMetrics(
    supabase,
    teamId,
    range,
    customFrom,
    customTo,
  );

  const { appsInRange, interviewsInRange, activeProfiles, bidderNameById, applicationRows } =
    data;

  const scopedInterviews = interviewsInRange;

  const pipelineCounts: Record<string, number> = {
    [ApplicationStatus.INTERVIEW_SCHEDULED]: appsInRange.filter(
      (app) => mapApplicationStatus(app.status) === ApplicationStatus.INTERVIEW_SCHEDULED,
    ).length,
    [ApplicationStatus.WON]: appsInRange.filter(
      (app) => mapApplicationStatus(app.status) === ApplicationStatus.WON,
    ).length,
  };

  const profilePerformance = data.profilePerformanceProfiles.map((profile) => {
    const profileApps = appsInRange.filter(
      (app) => app.candidate_profile_id === profile.id,
    );
    const profileInterviews = interviewsInRange.filter((interview) =>
      profileApps.some((app) =>
        interviewBelongsToSubmission(interview, app, applicationRows),
      ),
    );

    const assignedBidders = data.assignmentRows
      .filter((row) => row.candidate_profile_id === profile.id)
      .map((row) => bidderNameById.get(row.bidder_id))
      .filter((name): name is string => Boolean(name));

    return {
      profileId: profile.id,
      profileName: profile.display_name,
      title: profile.title,
      assignedBidders,
      appliedCount: profileApps.length,
      scheduledInterviews: profileInterviews.length,
      interviewRate: computeInterviewRate(
        profileApps.length,
        profileInterviews.length,
      ),
    };
  });

  const needsCaller = appsInRange.filter((app) => {
    if (mapApplicationStatus(app.status) !== ApplicationStatus.RECRUITER_REPLIED) {
      return false;
    }
    return !scopedInterviews.some(
      (interview) =>
        interviewBelongsToSubmission(interview, app, applicationRows) &&
        interview.status === InterviewStatus.SCHEDULED,
    );
  }).length;

  const pendingOutcomes = scopedInterviews.filter(
    (interview) =>
      interview.outcome === InterviewOutcome.PENDING &&
      interview.status === InterviewStatus.COMPLETED,
  ).length;

  return {
    periodLabel: data.periodLabel,
    appliedCount: appsInRange.length,
    uniqueJobsApplied: data.uniqueJobsApplied,
    scheduledInterviews: interviewsInRange.length,
    interviewRate: computeInterviewRate(
      appsInRange.length,
      interviewsInRange.length,
    ),
    activeProfiles: activeProfiles.length,
    activeBidders: data.bidders.length,
    pipelineCounts,
    profilePerformance,
    bidderPerformance: buildBidderPerformanceRows(data),
    callerPerformance: buildCallerPerformanceRows(data),
    needsCaller,
    pendingOutcomes,
  };
}
