import {
  addReportingCalendarDays,
  endOfReportingDay,
  endOfReportingMonth,
  endOfReportingWeek,
  formatReportingDate,
  formatReportingDateTime,
  formatReportingMonthYear,
  getReportingZonedParts,
  parseReportingDateKey,
  startOfReportingDay,
  startOfReportingMonth,
  startOfReportingWeek,
  toReportingDateKey,
  zonedWallClockToInstant,
} from "@/lib/reporting/zoned-bounds";
import { REPORTING_TIMEZONE_LABEL } from "@/lib/reporting/timezone";

export type ReportingDateRange =
  | "last_6_hours"
  | "last_12_hours"
  | "last_24_hours"
  | "yesterday"
  | "this_week"
  | "last_week"
  | "last_7_days"
  | "this_month"
  | "last_month"
  | "last_30_days"
  | "last_90_days"
  | "last_6_months"
  | "custom"
  /** @deprecated use `last_90_days` */
  | "3_months"
  /** @deprecated use `last_6_months` */
  | "6_months";

/** Alias used across dashboards, reports, team applications, and interviews. */
export type DashboardDateRange = ReportingDateRange;

export type BidderReportDateRange = ReportingDateRange;

export const REPORTING_DATE_RANGE_VALUES: ReportingDateRange[] = [
  "last_6_hours",
  "last_12_hours",
  "last_24_hours",
  "yesterday",
  "this_week",
  "last_week",
  "last_7_days",
  "this_month",
  "last_month",
  "last_30_days",
  "last_90_days",
  "last_6_months",
  "custom",
  "3_months",
  "6_months",
];

export const REPORTING_DATE_RANGE_LABELS: Record<ReportingDateRange, string> = {
  last_6_hours: "Last 6 hours",
  last_12_hours: "Last 12 hours",
  last_24_hours: "Last 24 hours (today)",
  yesterday: "Yesterday",
  this_week: "This week",
  last_week: "Last week",
  last_7_days: "Last 7 days",
  this_month: "This month",
  last_month: "Last month",
  last_30_days: "Last 30 days",
  last_90_days: "Last 90 days",
  last_6_months: "Last 6 months",
  custom: "Custom range",
  "3_months": "Last 90 days",
  "6_months": "Last 6 months",
};

/** @deprecated use REPORTING_DATE_RANGE_LABELS */
export const DASHBOARD_DATE_RANGE_LABELS = REPORTING_DATE_RANGE_LABELS;

export interface ReportingDateRangeGroup {
  label: string;
  ranges: ReportingDateRange[];
}

export const REPORTING_DATE_RANGE_GROUPS: ReportingDateRangeGroup[] = [
  {
    label: "Recent",
    ranges: ["last_6_hours", "last_12_hours", "last_24_hours"],
  },
  {
    label: "Daily",
    ranges: ["yesterday"],
  },
  {
    label: "Weekly",
    ranges: ["this_week", "last_week", "last_7_days"],
  },
  {
    label: "Monthly",
    ranges: ["this_month", "last_month", "last_30_days"],
  },
  {
    label: "Longer",
    ranges: ["last_90_days", "last_6_months"],
  },
  {
    label: "Other",
    ranges: ["custom"],
  },
];

export function isReportingDateRange(value: string): value is ReportingDateRange {
  return REPORTING_DATE_RANGE_VALUES.includes(value as ReportingDateRange);
}

export function normalizeReportingDateRange(
  range: ReportingDateRange,
): Exclude<ReportingDateRange, "3_months" | "6_months"> {
  if (range === "3_months") return "last_90_days";
  if (range === "6_months") return "last_6_months";
  return range;
}

export function getDefaultReportingCustomFrom(reference = new Date()): string {
  const parts = getReportingZonedParts(reference);
  const from = addReportingCalendarDays(parts.year, parts.month, parts.day, -29);
  return `${from.year}-${String(from.month).padStart(2, "0")}-${String(from.day).padStart(2, "0")}`;
}

export function getDefaultReportingCustomTo(reference = new Date()): string {
  return toReportingDateKey(reference);
}

/** @deprecated use getDefaultReportingCustomFrom */
export const getDefaultDashboardCustomFrom = getDefaultReportingCustomFrom;

/** @deprecated use getDefaultReportingCustomTo */
export const getDefaultDashboardCustomTo = getDefaultReportingCustomTo;

/** @deprecated use getDefaultReportingCustomFrom */
export const getDefaultBidderReportCustomFrom = getDefaultReportingCustomFrom;

/** @deprecated use getDefaultReportingCustomTo */
export const getDefaultBidderReportCustomTo = getDefaultReportingCustomTo;

function rollingHours(reference: Date, hours: number): { start: Date; end: Date; label: string } {
  const end = reference;
  const start = new Date(end.getTime() - hours * 60 * 60 * 1000);
  const labelKey =
    hours === 6 ? "last_6_hours" : hours === 12 ? "last_12_hours" : "last_24_hours";
  return {
    start,
    end,
    label: `${REPORTING_DATE_RANGE_LABELS[labelKey]} · ${formatReportingDateTime(start)} – ${formatReportingDateTime(end)} · ${REPORTING_TIMEZONE_LABEL}`,
  };
}

function rollingDays(reference: Date, days: number, labelKey: ReportingDateRange): {
  start: Date;
  end: Date;
  label: string;
} {
  const end = reference;
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    start,
    end,
    label: `${REPORTING_DATE_RANGE_LABELS[labelKey]} · ${formatReportingDate(start)} – ${formatReportingDate(end)} · ${REPORTING_TIMEZONE_LABEL}`,
  };
}

export function resolveReportingBounds(
  range: ReportingDateRange,
  customFrom?: string,
  customTo?: string,
  reference = new Date(),
): { start: Date; end: Date; label: string } {
  const normalized = normalizeReportingDateRange(range);

  if (normalized === "custom") {
    const fromKey = customFrom ?? getDefaultReportingCustomFrom(reference);
    const toKey = customTo ?? getDefaultReportingCustomTo(reference);
    const fromParts = parseReportingDateKey(fromKey);
    const toParts = parseReportingDateKey(toKey);
    let start = startOfReportingDay(
      zonedWallClockToInstant(fromParts.year, fromParts.month, fromParts.day, 12, 0),
    );
    let end = endOfReportingDay(
      zonedWallClockToInstant(toParts.year, toParts.month, toParts.day, 12, 0),
    );
    if (start.getTime() > end.getTime()) {
      [start, end] = [end, start];
    }
    return {
      start,
      end,
      label: `${formatReportingDate(start)} – ${formatReportingDate(end)} · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  if (normalized === "last_6_hours") return rollingHours(reference, 6);
  if (normalized === "last_12_hours") return rollingHours(reference, 12);
  if (normalized === "last_24_hours") return rollingHours(reference, 24);

  if (normalized === "yesterday") {
    const today = getReportingZonedParts(reference);
    const y = addReportingCalendarDays(today.year, today.month, today.day, -1);
    const start = zonedWallClockToInstant(y.year, y.month, y.day, 0, 0);
    const end = endOfReportingDay(
      zonedWallClockToInstant(y.year, y.month, y.day, 12, 0),
    );
    return {
      start,
      end,
      label: `Yesterday · ${formatReportingDate(start)} · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  if (normalized === "this_week") {
    const start = startOfReportingWeek(reference);
    const end = reference;
    return {
      start,
      end,
      label: `This week · ${formatReportingDate(start)} – ${formatReportingDate(end)} · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  if (normalized === "last_week") {
    const thisWeekStart = startOfReportingWeek(reference);
    const lastWeekEnd = new Date(thisWeekStart.getTime() - 1);
    const start = startOfReportingWeek(lastWeekEnd);
    const end = endOfReportingWeek(lastWeekEnd);
    return {
      start,
      end,
      label: `Last week · ${formatReportingDate(start)} – ${formatReportingDate(end)} · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  if (normalized === "last_7_days") return rollingDays(reference, 7, "last_7_days");

  if (normalized === "this_month") {
    const start = startOfReportingMonth(reference);
    const end = reference;
    return {
      start,
      end,
      label: `${formatReportingMonthYear(start)} (to date) · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  if (normalized === "last_month") {
    const current = getReportingZonedParts(reference);
    const prevMonthAnchor = addReportingCalendarDays(current.year, current.month, 1, -1);
    const start = startOfReportingMonth(
      zonedWallClockToInstant(
        prevMonthAnchor.year,
        prevMonthAnchor.month,
        prevMonthAnchor.day,
        12,
        0,
      ),
    );
    const end = endOfReportingMonth(start);
    return {
      start,
      end,
      label: `${formatReportingMonthYear(start)} · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  if (normalized === "last_30_days") return rollingDays(reference, 30, "last_30_days");
  if (normalized === "last_90_days") return rollingDays(reference, 90, "last_90_days");

  if (normalized === "last_6_months") {
    const current = getReportingZonedParts(reference);
    let month = current.month - 5;
    let year = current.year;
    while (month <= 0) {
      month += 12;
      year -= 1;
    }
    const start = zonedWallClockToInstant(year, month, 1, 0, 0);
    const end = reference;
    return {
      start,
      end,
      label: `${formatReportingDate(start)} – ${formatReportingDate(end)} · ${REPORTING_TIMEZONE_LABEL}`,
    };
  }

  const end = reference;
  const start = new Date(end.getTime() - 90 * 24 * 60 * 60 * 1000);
  return {
    start,
    end,
    label: `${formatReportingDate(start)} – ${formatReportingDate(end)} · ${REPORTING_TIMEZONE_LABEL}`,
  };
}

/** @deprecated use resolveReportingBounds */
export const resolveDashboardBounds = resolveReportingBounds;

/** @deprecated use resolveReportingBounds */
export function resolveBidderReportBounds(
  range: ReportingDateRange,
  customFrom?: string,
  customTo?: string,
  reference = new Date(),
): { start: Date; end: Date; label: string; periodStart: string; periodEnd: string } {
  const { start, end, label } = resolveReportingBounds(
    range,
    customFrom,
    customTo,
    reference,
  );
  return {
    start,
    end,
    label,
    periodStart: toReportingDateKey(start),
    periodEnd: toReportingDateKey(end),
  };
}

export function inDashboardRange(iso: string | null, start: Date, end: Date): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= start.getTime() && t <= end.getTime();
}

export function computeInterviewRate(applied: number, scheduled: number): number {
  if (applied <= 0) return 0;
  return Math.round((scheduled / applied) * 1000) / 10;
}
