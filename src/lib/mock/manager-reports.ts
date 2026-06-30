import { getMergedInterviews } from "@/lib/mock/assignments-store";
import {
  computeInterviewRate,
  DashboardDateRange,
  filterApplicationsInRange,
  filterInterviewsInRange,
  getActiveBidderProfiles,
  resolveDashboardBounds,
} from "@/lib/mock/manager-dashboard";
import { getBidderProfileAssignmentsMap } from "@/lib/mock/bidder-profiles";
import {
  getManagerTeamApplications,
  isActiveApplicationStatus,
} from "@/lib/mock/team-applications";
import { getTeamBidders, getTeamCallers } from "@/lib/mock/team-roster";
import { MOCK_USERS } from "@/lib/mock/users";
import { ApplicationStatus, InterviewOutcome, InterviewStatus } from "@/types";

export interface ReportFunnelRow {
  stage: string;
  count: number;
}

export interface ReportProfileRow {
  profileName: string;
  title: string;
  bidders: string;
  applications: number;
  interviews: number;
  interviewRate: number;
  wins: number;
}

export interface ReportBidderRow {
  name: string;
  applications: number;
  active: number;
  interviews: number;
  wins: number;
  interviewRate: number;
}

export interface ReportCallerRow {
  name: string;
  scheduled: number;
  completed: number;
  passRate: number;
  pendingOutcomes: number;
}

export interface ManagerReportData {
  periodLabel: string;
  summary: {
    applications: number;
    activeApplications: number;
    interviews: number;
    interviewRate: number;
    wins: number;
    lost: number;
  };
  funnel: ReportFunnelRow[];
  profiles: ReportProfileRow[];
  bidders: ReportBidderRow[];
  callers: ReportCallerRow[];
}

export interface InterviewIndexBidderOption {
  id: string;
  name: string;
}

export interface InterviewIndexBucket {
  key: string;
  label: string;
  dateLabel: string;
  applications: number;
  interviews: number;
  index: number;
}

export interface InterviewIndexReport {
  periodLabel: string;
  chartGranularity: "day" | "week" | "month";
  selectedBidderId: "all" | string;
  selectedBidderName: string;
  /** Weighted team index — interviews ÷ applications for all bidders. */
  teamIndex: number;
  teamApplications: number;
  teamInterviews: number;
  /** Index for the selected bidder filter. */
  index: number;
  applications: number;
  interviews: number;
  chart: InterviewIndexBucket[];
  bidders: InterviewIndexBidderOption[];
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function endOfUtcDay(d: Date): Date {
  const day = startOfUtcDay(d);
  day.setUTCHours(23, 59, 59, 999);
  return day;
}

function startOfUtcWeek(d: Date): Date {
  const day = startOfUtcDay(d);
  const dow = day.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  day.setUTCDate(day.getUTCDate() + diff);
  return day;
}

function endOfUtcMonth(d: Date): Date {
  return endOfUtcDay(
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)),
  );
}

function daysBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

type BucketDef = { key: string; label: string; start: Date; end: Date };

function pickChartGranularity(start: Date, end: Date): "day" | "week" | "month" {
  const span = daysBetween(start, end);
  if (span <= 14) return "day";
  if (span <= 90) return "week";
  return "month";
}

function buildBucketDefs(
  start: Date,
  end: Date,
  granularity: "day" | "week" | "month",
): BucketDef[] {
  const buckets: BucketDef[] = [];

  if (granularity === "day") {
    const cursor = startOfUtcDay(start);
    while (cursor.getTime() <= end.getTime()) {
      const dayEnd = endOfUtcDay(cursor);
      buckets.push({
        key: toDateKey(cursor),
        label: cursor.toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: "UTC",
        }),
        start: new Date(cursor),
        end: dayEnd,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return buckets;
  }

  if (granularity === "week") {
    let cursor = startOfUtcWeek(start);
    let weekNum = 1;
    while (cursor.getTime() <= end.getTime()) {
      const weekEnd = endOfUtcDay(new Date(cursor));
      weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
      const clampedEnd = weekEnd.getTime() > end.getTime() ? end : weekEnd;
      buckets.push({
        key: `w-${toDateKey(cursor)}`,
        label: `W${weekNum}`,
        start: new Date(cursor),
        end: clampedEnd,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 7);
      weekNum++;
    }
    return buckets;
  }

  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cursor.getTime() <= end.getTime()) {
    const monthStart = new Date(cursor);
    const monthEnd = endOfUtcMonth(cursor);
    const clampedStart = monthStart.getTime() < start.getTime() ? start : monthStart;
    const clampedEnd = monthEnd.getTime() > end.getTime() ? end : monthEnd;
    buckets.push({
      key: `${cursor.getUTCFullYear()}-${pad(cursor.getUTCMonth() + 1)}`,
      label: cursor.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      start: clampedStart,
      end: clampedEnd,
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return buckets;
}

function inTimeRange(iso: string, start: Date, end: Date): boolean {
  const t = new Date(iso).getTime();
  return t >= start.getTime() && t <= end.getTime();
}

function isRecruiterEngaged(status: ApplicationStatus): boolean {
  return (
    status === ApplicationStatus.RECRUITER_REPLIED ||
    status === ApplicationStatus.INTERVIEW_SCHEDULED ||
    status === ApplicationStatus.INTERVIEW_DONE ||
    status === ApplicationStatus.WON
  );
}

export function getManagerReportData(
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
  teamId: string | null = null,
): ManagerReportData {
  const { start, end, label } = resolveDashboardBounds(
    range,
    customFrom,
    customTo,
  );

  const teamApps = getManagerTeamApplications(teamId);
  const appsInRange = teamApps.filter((app) => {
    const t = new Date(app.submittedAt).getTime();
    return t >= start.getTime() && t <= end.getTime();
  });
  const appIds = new Set(appsInRange.map((a) => a.id));

  const interviewsInRange = getMergedInterviews().filter((interview) => {
    if (!appIds.has(interview.applicationId)) return false;
    const t = new Date(interview.scheduledAt).getTime();
    return t >= start.getTime() && t <= end.getTime();
  });

  const wins = appsInRange.filter((a) => a.status === ApplicationStatus.WON).length;
  const lost = appsInRange.filter((a) => a.status === ApplicationStatus.LOST).length;
  const active = appsInRange.filter((a) => isActiveApplicationStatus(a.status)).length;
  const recruiterEngaged = appsInRange.filter((a) =>
    isRecruiterEngaged(a.status),
  ).length;
  const interviewScheduledApps = appsInRange.filter(
    (a) =>
      a.status === ApplicationStatus.INTERVIEW_SCHEDULED ||
      a.status === ApplicationStatus.INTERVIEW_DONE ||
      a.status === ApplicationStatus.WON,
  ).length;

  const profiles = getActiveBidderProfiles().map((profile) => {
    const apps = filterApplicationsInRange(
      teamApps,
      start,
      end,
      [profile.id],
    );
    const profileAppIds = apps.map((a) => a.id);
    const interviews = filterInterviewsInRange(
      getMergedInterviews(),
      start,
      end,
      profileAppIds,
    );
    const assignedBidders = Object.entries(getBidderProfileAssignmentsMap())
      .filter(([, ids]) => ids.includes(profile.id))
      .map(([bidderId]) => {
        const user = MOCK_USERS.find((u) => u.id === bidderId);
        return user ? `${user.firstName} ${user.lastName}` : bidderId;
      });

    return {
      profileName: profile.displayName,
      title: profile.title,
      bidders: assignedBidders.join(", ") || "—",
      applications: apps.length,
      interviews: interviews.length,
      interviewRate: computeInterviewRate(apps.length, interviews.length),
      wins: apps.filter((a) => a.status === ApplicationStatus.WON).length,
    };
  });

  const bidders = getTeamBidders(teamId).map((bidder) => {
    const name = `${bidder.firstName} ${bidder.lastName}`;
    const apps = appsInRange.filter((a) => a.bidderId === bidder.id);
    const bidderAppIds = apps.map((a) => a.id);
    const interviews = interviewsInRange.filter((i) =>
      bidderAppIds.includes(i.applicationId),
    );

    return {
      name,
      applications: apps.length,
      active: apps.filter((a) => isActiveApplicationStatus(a.status)).length,
      interviews: interviews.length,
      wins: apps.filter((a) => a.status === ApplicationStatus.WON).length,
      interviewRate: computeInterviewRate(apps.length, interviews.length),
    };
  });

  const callers = getTeamCallers(teamId).map((caller) => {
    const interviews = getMergedInterviews().filter(
      (i) => i.callerId === caller.id && appIds.has(i.applicationId),
    );
    const inPeriod = interviews.filter((i) => {
      const t = new Date(i.scheduledAt).getTime();
      return t >= start.getTime() && t <= end.getTime();
    });
    const completed = inPeriod.filter((i) => i.status === InterviewStatus.COMPLETED);
    const passed = completed.filter(
      (i) =>
        i.outcome === InterviewOutcome.PASSED ||
        i.outcome === InterviewOutcome.NEXT_ROUND,
    );

    return {
      name: `${caller.firstName} ${caller.lastName}`,
      scheduled: inPeriod.filter((i) => i.status === InterviewStatus.SCHEDULED)
        .length,
      completed: completed.length,
      passRate:
        completed.length === 0
          ? 0
          : Math.round((passed.length / completed.length) * 100),
      pendingOutcomes: inPeriod.filter(
        (i) => i.outcome === InterviewOutcome.PENDING,
      ).length,
    };
  });

  return {
    periodLabel: label,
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
    bidders,
    callers,
  };
}

export function getInterviewIndexReport(
  range: DashboardDateRange,
  customFrom: string | undefined,
  customTo: string | undefined,
  teamId: string | null,
  bidderFilter: "all" | string = "all",
): InterviewIndexReport {
  const { start, end, label } = resolveDashboardBounds(
    range,
    customFrom,
    customTo,
  );

  const teamApps = getManagerTeamApplications(teamId);
  const allInterviews = getMergedInterviews();
  const bidderOptions = getTeamBidders(teamId).map((bidder) => ({
    id: bidder.id,
    name: `${bidder.firstName} ${bidder.lastName}`,
  }));

  const selectedBidder =
    bidderFilter === "all"
      ? null
      : bidderOptions.find((b) => b.id === bidderFilter) ?? null;

  const appsInRange = teamApps.filter((app) =>
    inTimeRange(app.submittedAt, start, end),
  );
  const teamAppIds = new Set(appsInRange.map((a) => a.id));
  const teamInterviewsInRange = allInterviews.filter(
    (interview) =>
      teamAppIds.has(interview.applicationId) &&
      inTimeRange(interview.scheduledAt, start, end),
  );

  const filteredApps =
    selectedBidder === null
      ? appsInRange
      : appsInRange.filter((a) => a.bidderId === selectedBidder.id);
  const filteredAppIds = new Set(filteredApps.map((a) => a.id));
  const filteredInterviews = teamInterviewsInRange.filter((interview) =>
    filteredAppIds.has(interview.applicationId),
  );

  const granularity = pickChartGranularity(start, end);
  const bucketDefs = buildBucketDefs(start, end, granularity);
  const chart: InterviewIndexBucket[] = bucketDefs.map((bucket) => {
    const bucketApps = filteredApps.filter((app) =>
      inTimeRange(app.submittedAt, bucket.start, bucket.end),
    );
    const bucketAppIds = new Set(bucketApps.map((a) => a.id));
    const bucketInterviews = filteredInterviews.filter(
      (interview) =>
        bucketAppIds.has(interview.applicationId) &&
        inTimeRange(interview.scheduledAt, bucket.start, bucket.end),
    );

    return {
      key: bucket.key,
      label: bucket.label,
      dateLabel: `${formatShortDate(bucket.start)} – ${formatShortDate(bucket.end)}`,
      applications: bucketApps.length,
      interviews: bucketInterviews.length,
      index: computeInterviewRate(bucketApps.length, bucketInterviews.length),
    };
  });

  return {
    periodLabel: label,
    chartGranularity: granularity,
    selectedBidderId: selectedBidder?.id ?? "all",
    selectedBidderName: selectedBidder?.name ?? "All bidders",
    teamIndex: computeInterviewRate(
      appsInRange.length,
      teamInterviewsInRange.length,
    ),
    teamApplications: appsInRange.length,
    teamInterviews: teamInterviewsInRange.length,
    index: computeInterviewRate(filteredApps.length, filteredInterviews.length),
    applications: filteredApps.length,
    interviews: filteredInterviews.length,
    chart,
    bidders: bidderOptions,
  };
}
