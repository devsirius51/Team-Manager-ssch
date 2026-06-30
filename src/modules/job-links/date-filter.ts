import {
  addReportingCalendarDays,
  endOfReportingDay,
  getReportingZonedParts,
  parseReportingDateKey,
  startOfReportingDay,
  toReportingDateKey,
  zonedWallClockToInstant,
} from "@/lib/reporting/zoned-bounds";
import { REPORTING_TIMEZONE, REPORTING_TIMEZONE_LABEL } from "@/lib/reporting/timezone";
import { zonedLocalDateTimeToUtcIso } from "@/lib/timezones/zoned-datetime";
import { JobLink, JobLinkFilters } from "@/modules/job-links/types";

export type PostedDatePreset =
  | "all"
  | "last_6_hours"
  | "last_12_hours"
  | "last_24_hours"
  | "today"
  | "yesterday"
  | "past_week"
  | "past_month"
  /** Single calendar day in GMT+9 (YYYY-MM-DD) */
  | "custom"
  /** Wall-clock datetime range in GMT+9 (postedFrom / postedTo) */
  | "custom_range";

export const POSTED_DATE_PRESET_VALUES: PostedDatePreset[] = [
  "all",
  "last_6_hours",
  "last_12_hours",
  "last_24_hours",
  "today",
  "yesterday",
  "past_week",
  "past_month",
  "custom",
  "custom_range",
];

export const POSTED_DATE_PRESET_LABELS: Record<PostedDatePreset, string> = {
  all: "All times",
  last_6_hours: "Last 6 hours",
  last_12_hours: "Last 12 hours",
  last_24_hours: "Last 24 hours",
  today: "Today",
  yesterday: "Yesterday",
  past_week: "Past 7 days",
  past_month: "Past 30 days",
  custom: "Specific day",
  custom_range: "Custom range",
};

export const POSTED_DATE_PRESET_GROUPS: {
  label: string;
  presets: PostedDatePreset[];
}[] = [
  {
    label: "Real time",
    presets: ["last_6_hours", "last_12_hours", "last_24_hours"],
  },
  {
    label: "Days",
    presets: ["today", "yesterday", "past_week", "past_month"],
  },
  {
    label: "Custom",
    presets: ["custom", "custom_range"],
  },
];

export function isPostedDatePreset(value: string): value is PostedDatePreset {
  return POSTED_DATE_PRESET_VALUES.includes(value as PostedDatePreset);
}

/** Calendar date key YYYY-MM-DD in GMT+9 from ISO instant */
export function toPostedDateKey(iso: string): string {
  return toReportingDateKey(new Date(iso), REPORTING_TIMEZONE);
}

export function todayPostedDateKey(reference = new Date()): string {
  return toReportingDateKey(reference, REPORTING_TIMEZONE);
}

export function defaultPostedRangeFrom(reference = new Date()): string {
  const parts = getReportingZonedParts(reference, REPORTING_TIMEZONE);
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T00:00`;
}

export function defaultPostedRangeTo(reference = new Date()): string {
  const parts = getReportingZonedParts(reference, REPORTING_TIMEZONE);
  const hour = String(parts.hour).padStart(2, "0");
  const minute = String(parts.minute).padStart(2, "0");
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${hour}:${minute}`;
}

function parseReportingLocalDateTime(local: string): Date | null {
  const trimmed = local.trim();
  if (!trimmed) return null;
  try {
    return new Date(zonedLocalDateTimeToUtcIso(trimmed, REPORTING_TIMEZONE));
  } catch {
    return null;
  }
}

export interface PostedInstantBounds {
  start: Date | null;
  end: Date | null;
}

export function resolvePostedInstantBounds(
  filters: JobLinkFilters,
  reference = new Date(),
): PostedInstantBounds | null {
  const preset = filters.postedDatePreset ?? "all";
  if (preset === "all") return null;

  switch (preset) {
    case "last_6_hours":
      return {
        start: new Date(reference.getTime() - 6 * 60 * 60 * 1000),
        end: reference,
      };
    case "last_12_hours":
      return {
        start: new Date(reference.getTime() - 12 * 60 * 60 * 1000),
        end: reference,
      };
    case "last_24_hours":
      return {
        start: new Date(reference.getTime() - 24 * 60 * 60 * 1000),
        end: reference,
      };
    case "today":
      return {
        start: startOfReportingDay(reference, REPORTING_TIMEZONE),
        end: reference,
      };
    case "yesterday": {
      const parts = getReportingZonedParts(reference, REPORTING_TIMEZONE);
      const prior = addReportingCalendarDays(
        parts.year,
        parts.month,
        parts.day,
        -1,
        REPORTING_TIMEZONE,
      );
      const anchor = zonedWallClockToInstant(
        prior.year,
        prior.month,
        prior.day,
        12,
        0,
        REPORTING_TIMEZONE,
      );
      return {
        start: startOfReportingDay(anchor, REPORTING_TIMEZONE),
        end: endOfReportingDay(anchor, REPORTING_TIMEZONE),
      };
    }
    case "past_week": {
      const parts = getReportingZonedParts(reference, REPORTING_TIMEZONE);
      const weekAgo = addReportingCalendarDays(
        parts.year,
        parts.month,
        parts.day,
        -6,
        REPORTING_TIMEZONE,
      );
      return {
        start: zonedWallClockToInstant(
          weekAgo.year,
          weekAgo.month,
          weekAgo.day,
          0,
          0,
          REPORTING_TIMEZONE,
        ),
        end: reference,
      };
    }
    case "past_month": {
      const parts = getReportingZonedParts(reference, REPORTING_TIMEZONE);
      const monthAgo = addReportingCalendarDays(
        parts.year,
        parts.month,
        parts.day,
        -29,
        REPORTING_TIMEZONE,
      );
      return {
        start: zonedWallClockToInstant(
          monthAgo.year,
          monthAgo.month,
          monthAgo.day,
          0,
          0,
          REPORTING_TIMEZONE,
        ),
        end: reference,
      };
    }
    case "custom": {
      if (!filters.postedOn) {
        return {
          start: startOfReportingDay(reference, REPORTING_TIMEZONE),
          end: reference,
        };
      }
      const { year, month, day } = parseReportingDateKey(filters.postedOn);
      const anchor = zonedWallClockToInstant(year, month, day, 12, 0, REPORTING_TIMEZONE);
      return {
        start: startOfReportingDay(anchor, REPORTING_TIMEZONE),
        end: endOfReportingDay(anchor, REPORTING_TIMEZONE),
      };
    }
    case "custom_range": {
      const from =
        parseReportingLocalDateTime(filters.postedFrom ?? "") ??
        startOfReportingDay(reference, REPORTING_TIMEZONE);
      const to =
        parseReportingLocalDateTime(filters.postedTo ?? "") ?? reference;
      return {
        start: from,
        end: to.getTime() >= from.getTime() ? to : from,
      };
    }
    default:
      return null;
  }
}

export function matchesPostedDateFilter(
  job: JobLink,
  filters: JobLinkFilters,
  reference = new Date(),
): boolean {
  const bounds = resolvePostedInstantBounds(filters, reference);
  if (!bounds) return true;

  const postedMs = new Date(job.postedAt).getTime();
  if (Number.isNaN(postedMs)) return false;

  if (bounds.start && postedMs < bounds.start.getTime()) return false;
  if (bounds.end && postedMs > bounds.end.getTime()) return false;
  return true;
}

export function postedDateFilterLabel(filters: JobLinkFilters): string {
  const preset = filters.postedDatePreset ?? "all";
  if (preset === "custom" && filters.postedOn) {
    return `${filters.postedOn} · ${REPORTING_TIMEZONE_LABEL}`;
  }
  if (preset === "custom_range" && (filters.postedFrom || filters.postedTo)) {
    const from = filters.postedFrom?.replace("T", " ") ?? "…";
    const to = filters.postedTo?.replace("T", " ") ?? "…";
    return `${from} – ${to} · ${REPORTING_TIMEZONE_LABEL}`;
  }
  return POSTED_DATE_PRESET_LABELS[preset];
}
