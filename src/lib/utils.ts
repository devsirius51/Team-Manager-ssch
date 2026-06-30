import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  formatReportingDateTime,
} from "@/lib/reporting/zoned-bounds";
import { REPORTING_TIMEZONE, REPORTING_TIMEZONE_LABEL } from "@/lib/reporting/timezone";
import { toPostedDateKey } from "@/modules/job-links/date-filter";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Posted date for job links in GMT+9: YYYY-MM-DD */
export function formatPostedDate(iso: string) {
  return toPostedDateKey(iso);
}

/** Posted date and time for job links in GMT+9 */
export function formatPostedDateTime(iso: string) {
  const instant = new Date(iso);
  return `${formatReportingDateTime(instant, REPORTING_TIMEZONE)} (${REPORTING_TIMEZONE_LABEL})`;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatInterviewScheduled(iso: string, timezone: string): string {
  const d = new Date(iso);
  const datePart = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const timePart = d.toLocaleString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: timezone,
  });
  const tzPart =
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "short",
    })
      .formatToParts(d)
      .find((part) => part.type === "timeZoneName")?.value ?? "UTC";

  return `${datePart} ${timePart} ${tzPart}`;
}

export function roleLabel(role: string) {
  return role
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
