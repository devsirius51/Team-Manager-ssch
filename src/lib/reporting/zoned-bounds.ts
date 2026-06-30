import { zonedLocalDateTimeToUtcIso } from "@/lib/timezones/zoned-datetime";
import { REPORTING_TIMEZONE } from "@/lib/reporting/timezone";

export type ReportingZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 0 = Sunday … 6 = Saturday in the reporting timezone */
  weekday: number;
};

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

export function getReportingZonedParts(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): ReportingZonedParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  });

  const parts = formatter.formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "0";
  const weekdayRaw = read("weekday");
  const hour = Number(read("hour"));

  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour: ((hour % 24) + 24) % 24,
    minute: Number(read("minute")),
    weekday: WEEKDAY_INDEX[weekdayRaw] ?? 0,
  };
}

export function zonedWallClockToInstant(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  timeZone = REPORTING_TIMEZONE,
): Date {
  const local = `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:${pad2(minute)}`;
  return new Date(zonedLocalDateTimeToUtcIso(local, timeZone));
}

export function addReportingCalendarDays(
  year: number,
  month: number,
  day: number,
  delta: number,
  timeZone = REPORTING_TIMEZONE,
): { year: number; month: number; day: number } {
  const anchor = zonedWallClockToInstant(year, month, day, 12, 0, timeZone);
  return getReportingZonedParts(
    new Date(anchor.getTime() + delta * 24 * 60 * 60 * 1000),
    timeZone,
  );
}

export function parseReportingDateKey(
  key: string,
  timeZone = REPORTING_TIMEZONE,
): { year: number; month: number; day: number } {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function startOfReportingDay(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): Date {
  const parts = getReportingZonedParts(instant, timeZone);
  return zonedWallClockToInstant(parts.year, parts.month, parts.day, 0, 0, timeZone);
}

export function endOfReportingDay(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): Date {
  const parts = getReportingZonedParts(instant, timeZone);
  const nextDay = addReportingCalendarDays(
    parts.year,
    parts.month,
    parts.day,
    1,
    timeZone,
  );
  const nextStart = zonedWallClockToInstant(
    nextDay.year,
    nextDay.month,
    nextDay.day,
    0,
    0,
    timeZone,
  );
  return new Date(nextStart.getTime() - 1);
}

export function startOfReportingWeek(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): Date {
  const parts = getReportingZonedParts(instant, timeZone);
  const daysFromMonday = parts.weekday === 0 ? 6 : parts.weekday - 1;
  const monday = addReportingCalendarDays(
    parts.year,
    parts.month,
    parts.day,
    -daysFromMonday,
    timeZone,
  );
  return zonedWallClockToInstant(monday.year, monday.month, monday.day, 0, 0, timeZone);
}

export function endOfReportingWeek(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): Date {
  const weekStart = startOfReportingWeek(instant, timeZone);
  const weekStartParts = getReportingZonedParts(weekStart, timeZone);
  const sunday = addReportingCalendarDays(
    weekStartParts.year,
    weekStartParts.month,
    weekStartParts.day,
    6,
    timeZone,
  );
  return endOfReportingDay(
    zonedWallClockToInstant(sunday.year, sunday.month, sunday.day, 12, 0, timeZone),
    timeZone,
  );
}

export function startOfReportingMonth(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): Date {
  const parts = getReportingZonedParts(instant, timeZone);
  return zonedWallClockToInstant(parts.year, parts.month, 1, 0, 0, timeZone);
}

export function endOfReportingMonth(
  instant = new Date(),
  timeZone = REPORTING_TIMEZONE,
): Date {
  const parts = getReportingZonedParts(instant, timeZone);
  const nextMonth =
    parts.month === 12
      ? { year: parts.year + 1, month: 1, day: 1 }
      : { year: parts.year, month: parts.month + 1, day: 1 };
  const nextStart = zonedWallClockToInstant(
    nextMonth.year,
    nextMonth.month,
    nextMonth.day,
    0,
    0,
    timeZone,
  );
  return new Date(nextStart.getTime() - 1);
}

export function toReportingDateKey(instant: Date, timeZone = REPORTING_TIMEZONE): string {
  const parts = getReportingZonedParts(instant, timeZone);
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function formatReportingDate(
  instant: Date,
  options?: Intl.DateTimeFormatOptions,
  timeZone = REPORTING_TIMEZONE,
): string {
  return instant.toLocaleDateString("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    ...options,
  });
}

export function formatReportingDateTime(
  instant: Date,
  timeZone = REPORTING_TIMEZONE,
): string {
  return instant.toLocaleString("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatReportingMonthYear(
  instant: Date,
  timeZone = REPORTING_TIMEZONE,
): string {
  return instant.toLocaleDateString("en-US", {
    timeZone,
    month: "long",
    year: "numeric",
  });
}
