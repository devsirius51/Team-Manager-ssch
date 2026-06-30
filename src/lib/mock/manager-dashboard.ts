import {
  mockApplications,
  mockInterviews,
  mockProfiles,
} from "@/lib/mock/data";
import { getBidderProfileAssignmentsMap } from "@/lib/mock/bidder-profiles";
import { MOCK_USERS } from "@/lib/mock/users";
import { getTeamBidders } from "@/lib/mock/team-roster";
import {
  Application,
  ApplicationStatus,
  Interview,
  InterviewOutcome,
  InterviewStatus,
  Profile,
  ProfileStatus,
  UserRole,
  UserStatus,
} from "@/types";

export type DashboardDateRange = "this_week" | "this_month" | "3_months" | "custom";

export const DASHBOARD_DATE_RANGE_LABELS: Record<DashboardDateRange, string> = {
  this_week: "This week",
  this_month: "This month",
  "3_months": "3 months",
  custom: "Custom range",
};

/** Aligns with mock job/application dates */
export const DASHBOARD_REFERENCE_TODAY = "2026-06-21";

const REFERENCE_TODAY = new Date(`${DASHBOARD_REFERENCE_TODAY}T12:00:00.000Z`);

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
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

export function getDefaultDashboardCustomFrom(): string {
  const d = new Date(REFERENCE_TODAY);
  d.setUTCDate(d.getUTCDate() - 29);
  return toDateKey(d);
}

export function getDefaultDashboardCustomTo(): string {
  return DASHBOARD_REFERENCE_TODAY;
}

export function resolveDashboardBounds(
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
): { start: Date; end: Date; label: string } {
  if (range === "custom") {
    const fromKey = customFrom ?? getDefaultDashboardCustomFrom();
    const toKey = customTo ?? getDefaultDashboardCustomTo();
    const start = startOfUtcDay(parseDateKey(fromKey));
    const end = endOfUtcDay(parseDateKey(toKey));
    const safeStart = start.getTime() <= end.getTime() ? start : end;
    const safeEnd = start.getTime() <= end.getTime() ? end : start;
    return {
      start: safeStart,
      end: safeEnd,
      label: `${formatShortDate(safeStart)} – ${formatShortDate(safeEnd)}`,
    };
  }

  const end = endOfUtcDay(REFERENCE_TODAY);

  if (range === "this_week") {
    const start = startOfUtcWeek(REFERENCE_TODAY);
    const weekEnd = endOfUtcDay(new Date(start));
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    return {
      start,
      end: weekEnd.getTime() > end.getTime() ? end : weekEnd,
      label: `${formatShortDate(start)} – ${formatShortDate(end)}`,
    };
  }

  if (range === "this_month") {
    const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
    return {
      start,
      end,
      label: end.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
    };
  }

  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 2, 1));
  return {
    start,
    end,
    label: `${formatShortDate(start)} – ${formatShortDate(end)}`,
  };
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function inRange(iso: string, start: Date, end: Date): boolean {
  const t = new Date(iso).getTime();
  return t >= start.getTime() && t <= end.getTime();
}

/** Profiles that are active and assigned to at least one bidder */
export function getActiveBidderProfiles(): Profile[] {
  const assignedIds = new Set(
    Object.values(getBidderProfileAssignmentsMap()).flat(),
  );
  return mockProfiles.filter(
    (p) => p.status === ProfileStatus.ACTIVE && assignedIds.has(p.id),
  );
}

export function filterApplicationsInRange(
  apps: Application[],
  start: Date,
  end: Date,
  profileIds?: string[],
): Application[] {
  return apps.filter((app) => {
    if (profileIds && !profileIds.includes(app.profileId)) return false;
    if (app.status === ApplicationStatus.DRAFT) return false;
    return inRange(app.submittedAt, start, end);
  });
}

export function filterInterviewsInRange(
  interviews: Interview[],
  start: Date,
  end: Date,
  applicationIds?: string[],
): Interview[] {
  return interviews.filter((interview) => {
    if (applicationIds && !applicationIds.includes(interview.applicationId)) {
      return false;
    }
    return inRange(interview.scheduledAt, start, end);
  });
}

export function computeInterviewRate(applied: number, scheduled: number): number {
  if (applied <= 0) return 0;
  return Math.round((scheduled / applied) * 1000) / 10;
}

export interface ProfilePerformanceRow {
  profileId: string;
  profileName: string;
  title: string;
  assignedBidders: string[];
  appliedCount: number;
  scheduledInterviews: number;
  interviewRate: number;
}

export function buildProfilePerformance(
  start: Date,
  end: Date,
  teamId?: string | null,
): ProfilePerformanceRow[] {
  const profiles = getActiveBidderProfiles();
  const scopedApps = mockApplications.filter((app) => {
    if (!teamId) return true;
    const bidder = MOCK_USERS.find((u) => u.id === app.bidderId);
    return bidder?.teamId === teamId;
  });

  return profiles.map((profile) => {
    const apps = filterApplicationsInRange(
      scopedApps,
      start,
      end,
      [profile.id],
    );
    const appIds = apps.map((a) => a.id);
    const interviews = filterInterviewsInRange(
      mockInterviews,
      start,
      end,
      appIds,
    );

    const assignedBidders = Object.entries(getBidderProfileAssignmentsMap())
      .filter(([, ids]) => ids.includes(profile.id))
      .map(([bidderId]) => {
        const user = MOCK_USERS.find((u) => u.id === bidderId);
        return user ? `${user.firstName} ${user.lastName}` : bidderId;
      });

    return {
      profileId: profile.id,
      profileName: profile.displayName,
      title: profile.title,
      assignedBidders,
      appliedCount: apps.length,
      scheduledInterviews: interviews.length,
      interviewRate: computeInterviewRate(apps.length, interviews.length),
    };
  });
}

export interface ManagerDashboardMetrics {
  periodLabel: string;
  appliedCount: number;
  scheduledInterviews: number;
  interviewRate: number;
  activeProfiles: number;
  activeBidders: number;
  pipelineCounts: Record<string, number>;
  profilePerformance: ProfilePerformanceRow[];
  needsCaller: number;
  pendingOutcomes: number;
}

export function getManagerDashboardMetrics(
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
  teamId?: string | null,
): ManagerDashboardMetrics {
  const { start, end, label } = resolveDashboardBounds(
    range,
    customFrom,
    customTo,
  );
  const activeProfiles = getActiveBidderProfiles();
  const profileIds = activeProfiles.map((p) => p.id);
  const teamApps = mockApplications.filter((app) => {
    if (teamId) {
      const bidder = MOCK_USERS.find((u) => u.id === app.bidderId);
      if (bidder?.teamId !== teamId) return false;
    }
    return profileIds.includes(app.profileId);
  });

  const appsInRange = filterApplicationsInRange(teamApps, start, end, profileIds);
  const appIds = appsInRange.map((a) => a.id);
  const interviewsInRange = filterInterviewsInRange(
    mockInterviews,
    start,
    end,
    appIds,
  );

  const pipelineStatuses = [
    ApplicationStatus.INTERVIEW_SCHEDULED,
    ApplicationStatus.WON,
  ];
  const pipelineCounts = pipelineStatuses.reduce(
    (acc, status) => {
      acc[status] = appsInRange.filter((a) => a.status === status).length;
      return acc;
    },
    {} as Record<string, number>,
  );

  const bidders = getTeamBidders(teamId);

  const teamInterviews = mockInterviews.filter((i) => {
    const app = mockApplications.find((a) => a.id === i.applicationId);
    if (!app || !profileIds.includes(app.profileId)) return false;
    if (teamId) {
      const bidder = MOCK_USERS.find((u) => u.id === app.bidderId);
      if (bidder?.teamId !== teamId) return false;
    }
    return true;
  });

  return {
    periodLabel: label,
    appliedCount: appsInRange.length,
    scheduledInterviews: interviewsInRange.length,
    interviewRate: computeInterviewRate(
      appsInRange.length,
      interviewsInRange.length,
    ),
    activeProfiles: activeProfiles.length,
    activeBidders: bidders.length,
    pipelineCounts,
    profilePerformance: buildProfilePerformance(start, end, teamId),
    needsCaller: appsInRange.filter(
      (a) =>
        a.status === ApplicationStatus.RECRUITER_REPLIED &&
        !teamInterviews.some((i) => i.applicationId === a.id),
    ).length,
    pendingOutcomes: teamInterviews.filter(
      (i) =>
        inRange(i.scheduledAt, start, end) &&
        i.outcome === InterviewOutcome.PENDING &&
        i.status === InterviewStatus.COMPLETED,
    ).length,
  };
}

export { getBidderRosterRows } from "@/lib/mock/team-roster";
