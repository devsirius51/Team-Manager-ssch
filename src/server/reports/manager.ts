import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildChartBucketDefs,
  formatShortUtcDate,
  inTimeRange,
  pickChartGranularity,
} from "@/lib/reports/chart-buckets";
import {
  computeInterviewRate,
  inDashboardRange,
  type DashboardDateRange,
} from "@/lib/dashboard/date-range";
import { isActiveApplicationStatus } from "@/lib/team-applications/utils";
import {
  applicationSubmittedAt,
  buildBidderPerformanceRows,
  buildCallerPerformanceRows,
  fullMemberName,
  loadManagerScopedMetrics,
  mapApplicationStatus,
  type ManagerScopedMetrics,
} from "@/server/metrics/manager-scoped";
import { ApplicationStatus } from "@/types";
import type {
  InterviewIndexReport,
  ManagerReportData,
  ManagerReportsResponse,
} from "@/types/reports";

function isRecruiterEngaged(status: ApplicationStatus): boolean {
  return (
    status === ApplicationStatus.RECRUITER_REPLIED ||
    status === ApplicationStatus.INTERVIEW_SCHEDULED ||
    status === ApplicationStatus.INTERVIEW_DONE ||
    status === ApplicationStatus.WON
  );
}

function buildManagerReport(data: ManagerScopedMetrics): ManagerReportData {
  const {
    periodLabel,
    appsInRange,
    interviewsInRange,
    profilePerformanceProfiles,
    assignmentRows,
    bidderNameById,
  } = data;

  const appsWithStatus = appsInRange.map((app) => ({
    ...app,
    mappedStatus: mapApplicationStatus(app.status),
  }));

  const wins = appsWithStatus.filter(
    (app) => app.mappedStatus === ApplicationStatus.WON,
  ).length;
  const lost = appsWithStatus.filter(
    (app) => app.mappedStatus === ApplicationStatus.LOST,
  ).length;
  const active = appsWithStatus.filter((app) =>
    isActiveApplicationStatus(app.mappedStatus),
  ).length;
  const recruiterEngaged = appsWithStatus.filter((app) =>
    isRecruiterEngaged(app.mappedStatus),
  ).length;
  const interviewScheduledApps = appsWithStatus.filter(
    (app) =>
      app.mappedStatus === ApplicationStatus.INTERVIEW_SCHEDULED ||
      app.mappedStatus === ApplicationStatus.INTERVIEW_DONE ||
      app.mappedStatus === ApplicationStatus.WON,
  ).length;

  const profiles = profilePerformanceProfiles.map((profile) => {
    const apps = appsInRange.filter(
      (app) => app.candidate_profile_id === profile.id,
    );
    const profileAppIds = new Set(apps.map((app) => app.id));
    const profileInterviews = interviewsInRange.filter((interview) =>
      profileAppIds.has(interview.application_id),
    );
    const assignedBidders = assignmentRows
      .filter((row) => row.candidate_profile_id === profile.id)
      .map((row) => bidderNameById.get(row.bidder_id))
      .filter((name): name is string => Boolean(name));

    return {
      profileName: profile.display_name,
      title: profile.title,
      bidders: assignedBidders.join(", ") || "—",
      applications: apps.length,
      interviews: profileInterviews.length,
      interviewRate: computeInterviewRate(apps.length, profileInterviews.length),
      wins: apps.filter((app) => mapApplicationStatus(app.status) === ApplicationStatus.WON)
        .length,
    };
  });

  const bidderReport = buildBidderPerformanceRows(data).map((row) => ({
    name: row.name,
    assignedProfiles: row.assignedProfiles,
    applications: row.applications,
    jobPoolStatus: row.jobPoolStatus,
    active: row.active,
    interviews: row.interviews,
    wins: row.wins,
    interviewRate: row.interviewRate,
  }));

  const callerReport = buildCallerPerformanceRows(data).map((row) => ({
    name: row.name,
    scheduled: row.scheduled,
    completed: row.completed,
    passRate: row.passRate,
    pendingOutcomes: row.pendingOutcomes,
  }));

  return {
    periodLabel,
    summary: {
      applications: appsInRange.length,
      activeApplications: active,
      interviews: interviewsInRange.length,
      interviewRate: computeInterviewRate(
        appsInRange.length,
        interviewsInRange.length,
      ),
      wins,
      lost,
    },
    funnel: [
      { stage: "Applications submitted", count: appsInRange.length },
      { stage: "Recruiter replied", count: recruiterEngaged },
      { stage: "Interview stage", count: interviewScheduledApps },
      { stage: "Offers won", count: wins },
    ],
    profiles,
    bidders: bidderReport,
    callers: callerReport,
  };
}

function buildInterviewIndexReport(
  data: ManagerScopedMetrics,
  bidderFilter: "all" | string,
): InterviewIndexReport {
  const { start, end, periodLabel, appsInRange, interviewsInRange, bidders } = data;

  const bidderOptions = bidders.map((bidder) => ({
    id: bidder.id,
    name: fullMemberName(bidder.first_name, bidder.last_name),
  }));

  const selectedBidder =
    bidderFilter === "all"
      ? null
      : (bidderOptions.find((bidder) => bidder.id === bidderFilter) ?? null);

  const filteredApps =
    selectedBidder === null
      ? appsInRange
      : appsInRange.filter((app) => app.bidder_id === selectedBidder.id);
  const filteredAppIds = new Set(filteredApps.map((app) => app.id));
  const filteredInterviews = interviewsInRange.filter((interview) =>
    filteredAppIds.has(interview.application_id),
  );

  const granularity = pickChartGranularity(start, end);
  const bucketDefs = buildChartBucketDefs(start, end, granularity);
  const chart = bucketDefs.map((bucket) => {
    const bucketApps = filteredApps.filter((app) =>
      inTimeRange(applicationSubmittedAt(app), bucket.start, bucket.end),
    );
    const bucketAppIds = new Set(bucketApps.map((app) => app.id));
    const bucketInterviews = filteredInterviews.filter(
      (interview) =>
        bucketAppIds.has(interview.application_id) &&
        inTimeRange(interview.scheduled_at, bucket.start, bucket.end),
    );

    return {
      key: bucket.key,
      label: bucket.label,
      dateLabel: `${formatShortUtcDate(bucket.start)} – ${formatShortUtcDate(bucket.end)}`,
      applications: bucketApps.length,
      interviews: bucketInterviews.length,
      index: computeInterviewRate(bucketApps.length, bucketInterviews.length),
    };
  });

  return {
    periodLabel,
    chartGranularity: granularity,
    selectedBidderId: selectedBidder?.id ?? "all",
    selectedBidderName: selectedBidder?.name ?? "All bidders",
    teamIndex: computeInterviewRate(appsInRange.length, interviewsInRange.length),
    teamApplications: appsInRange.length,
    teamInterviews: interviewsInRange.length,
    index: computeInterviewRate(filteredApps.length, filteredInterviews.length),
    applications: filteredApps.length,
    interviews: filteredInterviews.length,
    chart,
    bidders: bidderOptions,
  };
}

export async function getManagerReports(
  supabase: SupabaseClient,
  teamId: string | null,
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
  bidderFilter: "all" | string = "all",
): Promise<ManagerReportsResponse> {
  const loaded = await loadManagerScopedMetrics(
    supabase,
    teamId,
    range,
    customFrom,
    customTo,
  );

  return {
    report: buildManagerReport(loaded),
    interviewIndex: buildInterviewIndexReport(loaded, bidderFilter),
  };
}
