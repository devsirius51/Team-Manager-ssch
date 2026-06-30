import { getProfileById, getProfilesForBidder } from "@/lib/mock/bidder-profiles";
import {
  buildChartFromDistribution,
  generateReportRows,
  getTargetCounts,
} from "@/lib/mock/report-generator";

export type ReportDateRange =
  | "this_week"
  | "this_month"
  | "3_months"
  | "6_months"
  | "custom";

export const REPORT_DATE_RANGE_LABELS: Record<ReportDateRange, string> = {
  this_week: "This week",
  this_month: "This month",
  "3_months": "3 months",
  "6_months": "6 months",
  custom: "Custom range",
};

export interface ReportQuery {
  dateRange: ReportDateRange;
  customFrom?: string;
  customTo?: string;
}

export interface ReportJobRow {
  id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  description: string;
  techStack: string[];
  occurredAt: string;
}

export interface ReportInterviewRow extends ReportJobRow {
  scheduledAt: string;
}

export interface ReportChartBucket {
  key: string;
  label: string;
  dateLabel: string;
  appliedJobs: number;
  interviewsScheduled: number;
  offeredJobs: number;
}

export interface BidderProfileReport {
  profileId: string;
  profileName: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  chartGranularity: "day" | "week" | "month";
  counts: {
    appliedJobs: number;
    interviewsScheduled: number;
    offeredJobs: number;
  };
  chart: ReportChartBucket[];
  appliedJobs: ReportJobRow[];
  interviewsScheduled: ReportInterviewRow[];
  offeredJobs: ReportJobRow[];
}

/** Demo “today” — aligns with mock job/application dates */
export const REPORT_REFERENCE_TODAY = "2026-06-21";

const REFERENCE_TODAY = new Date(`${REPORT_REFERENCE_TODAY}T12:00:00.000Z`);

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

export function getDefaultCustomFrom(): string {
  const d = new Date(REFERENCE_TODAY);
  d.setUTCDate(d.getUTCDate() - 6);
  return toDateKey(d);
}

export function getDefaultCustomTo(): string {
  return REPORT_REFERENCE_TODAY;
}

export function resolveReportBounds(query: ReportQuery): {
  start: Date;
  end: Date;
  label: string;
} {
  if (query.dateRange === "custom") {
    const fromKey = query.customFrom ?? getDefaultCustomFrom();
    const toKey = query.customTo ?? getDefaultCustomTo();
    const start = startOfUtcDay(parseDateKey(fromKey));
    const end = endOfUtcDay(parseDateKey(toKey));
    const safeStart = start.getTime() <= end.getTime() ? start : end;
    const safeEnd = start.getTime() <= end.getTime() ? end : start;
    return {
      start: safeStart,
      end: safeEnd,
      label: `${formatShortDate(safeStart)} – ${formatShortDate(safeEnd)}, ${safeStart.getUTCFullYear()}`,
    };
  }

  const end = endOfUtcDay(REFERENCE_TODAY);
  let start: Date;

  switch (query.dateRange) {
    case "this_week": {
      start = startOfUtcWeek(REFERENCE_TODAY);
      const weekEnd = endOfUtcDay(new Date(start.getTime()));
      weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
      return {
        start,
        end: weekEnd,
        label: `${formatShortDate(start)} – ${formatShortDate(weekEnd)}, ${start.getUTCFullYear()}`,
      };
    }
    case "this_month": {
      start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
      return {
        start,
        end: endOfUtcMonth(end),
        label: end.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }),
      };
    }
    case "3_months": {
      start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 2, 1));
      return {
        start,
        end,
        label: `${formatShortDate(start)} – ${formatShortDate(end)}, ${end.getUTCFullYear()}`,
      };
    }
    case "6_months": {
      start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5, 1));
      return {
        start,
        end,
        label: `${formatShortDate(start)} – ${formatShortDate(end)}, ${end.getUTCFullYear()}`,
      };
    }
    default:
      start = startOfUtcWeek(REFERENCE_TODAY);
      return {
        start,
        end,
        label: `${formatShortDate(start)} – ${formatShortDate(end)}`,
      };
  }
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

export function getBidderProfileReport(
  bidderId: string,
  profileId: string,
  query: ReportQuery = { dateRange: "this_week" },
): BidderProfileReport | null {
  void bidderId;
  const profile = getProfileById(profileId);
  if (!profile) return null;

  const { start, end, label: periodLabel } = resolveReportBounds(query);
  const periodStart = toDateKey(start);
  const periodEnd = toDateKey(end);
  const periodDays = daysBetween(start, end);
  const exactSixMonths = query.dateRange === "6_months";

  const targets = getTargetCounts(profileId, periodDays, exactSixMonths);
  const granularity = pickChartGranularity(start, end);
  const defs = buildBucketDefs(start, end, granularity);

  const { appliedJobs, interviewsScheduled, offeredJobs } = generateReportRows(
    profileId,
    start,
    end,
    targets,
  );

  const chart = buildChartFromDistribution(defs, profileId, targets);

  return {
    profileId,
    profileName: profile.displayName,
    periodLabel,
    periodStart,
    periodEnd,
    chartGranularity: granularity,
    counts: {
      appliedJobs: targets.applied,
      interviewsScheduled: targets.interviews,
      offeredJobs: targets.offered,
    },
    chart,
    appliedJobs,
    interviewsScheduled,
    offeredJobs,
  };
}

export function getDefaultReportProfileId(bidderId: string): string | null {
  const profiles = getProfilesForBidder(bidderId);
  return profiles[0]?.id ?? null;
}
