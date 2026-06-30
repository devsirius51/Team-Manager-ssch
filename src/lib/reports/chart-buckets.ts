import {
  addReportingCalendarDays,
  endOfReportingDay,
  endOfReportingMonth,
  formatReportingDate,
  getReportingZonedParts,
  startOfReportingDay,
  startOfReportingWeek,
  toReportingDateKey,
  zonedWallClockToInstant,
} from "@/lib/reporting/zoned-bounds";
import { REPORTING_TIMEZONE } from "@/lib/reporting/timezone";

export function formatShortReportingDate(d: Date): string {
  return formatReportingDate(d, { month: "short", day: "numeric" });
}

function daysBetween(start: Date, end: Date): number {
  return Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
  );
}

function hoursBetween(start: Date, end: Date): number {
  return Math.max(1, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
}

type BucketDef = { key: string; label: string; start: Date; end: Date };

export function pickChartGranularity(
  start: Date,
  end: Date,
): "hour" | "day" | "week" | "month" {
  const hours = hoursBetween(start, end);
  if (hours <= 36) return "hour";
  const span = daysBetween(start, end);
  if (span <= 14) return "day";
  if (span <= 90) return "week";
  return "month";
}

export function buildChartBucketDefs(
  start: Date,
  end: Date,
  granularity: "hour" | "day" | "week" | "month",
): BucketDef[] {
  const buckets: BucketDef[] = [];

  if (granularity === "hour") {
    const cursor = new Date(start);
    cursor.setMinutes(0, 0, 0);
    while (cursor.getTime() <= end.getTime()) {
      const bucketStart = new Date(cursor);
      const bucketEnd = new Date(cursor.getTime() + 60 * 60 * 1000 - 1);
      const clampedEnd = bucketEnd.getTime() > end.getTime() ? end : bucketEnd;
      buckets.push({
        key: bucketStart.toISOString(),
        label: bucketStart.toLocaleTimeString("en-US", {
          timeZone: REPORTING_TIMEZONE,
          hour: "numeric",
          hour12: true,
        }),
        start: bucketStart,
        end: clampedEnd,
      });
      cursor.setTime(cursor.getTime() + 60 * 60 * 1000);
    }
    return buckets;
  }

  if (granularity === "day") {
    let cursor = startOfReportingDay(start);
    while (cursor.getTime() <= end.getTime()) {
      const dayEnd = endOfReportingDay(cursor);
      const clampedEnd = dayEnd.getTime() > end.getTime() ? end : dayEnd;
      buckets.push({
        key: toReportingDateKey(cursor),
        label: cursor.toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: REPORTING_TIMEZONE,
        }),
        start: new Date(cursor),
        end: clampedEnd,
      });
      const parts = getReportingZonedParts(cursor);
      const nextDay = addReportingCalendarDays(parts.year, parts.month, parts.day, 1);
      cursor = startOfReportingDay(
        zonedWallClockToInstant(nextDay.year, nextDay.month, nextDay.day, 12, 0),
      );
    }
    return buckets;
  }

  if (granularity === "week") {
    let cursor = startOfReportingWeek(start);
    let weekNum = 1;
    while (cursor.getTime() <= end.getTime()) {
      const weekEnd = endOfReportingDay(
        zonedWallClockToInstant(
          getReportingZonedParts(cursor).year,
          getReportingZonedParts(cursor).month,
          getReportingZonedParts(cursor).day + 6,
          12,
          0,
        ),
      );
      const clampedEnd = weekEnd.getTime() > end.getTime() ? end : weekEnd;
      buckets.push({
        key: `w-${toReportingDateKey(cursor)}`,
        label: `W${weekNum}`,
        start: new Date(cursor),
        end: clampedEnd,
      });
      const parts = getReportingZonedParts(cursor);
      const nextWeek = addReportingCalendarDays(parts.year, parts.month, parts.day, 7);
      cursor = startOfReportingWeek(
        zonedWallClockToInstant(nextWeek.year, nextWeek.month, nextWeek.day, 12, 0),
      );
      weekNum++;
    }
    return buckets;
  }

  const startParts = getReportingZonedParts(start);
  let year = startParts.year;
  let month = startParts.month;
  while (true) {
    const monthStart = zonedWallClockToInstant(year, month, 1, 0, 0);
    if (monthStart.getTime() > end.getTime()) break;
    const monthEnd = endOfReportingMonth(monthStart);
    const clampedStart = monthStart.getTime() < start.getTime() ? start : monthStart;
    const clampedEnd = monthEnd.getTime() > end.getTime() ? end : monthEnd;
    buckets.push({
      key: `${year}-${String(month).padStart(2, "0")}`,
      label: monthStart.toLocaleDateString("en-US", {
        month: "short",
        timeZone: REPORTING_TIMEZONE,
      }),
      start: clampedStart,
      end: clampedEnd,
    });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return buckets;
}

/** @deprecated use formatShortReportingDate */
export const formatShortUtcDate = formatShortReportingDate;

export function inTimeRange(iso: string, start: Date, end: Date): boolean {
  const t = new Date(iso).getTime();
  return t >= start.getTime() && t <= end.getTime();
}
