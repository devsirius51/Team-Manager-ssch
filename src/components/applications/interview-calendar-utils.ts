import type { PipelineScheduledInterview } from "@/types/application-pipeline";

export type CalendarView = "month" | "week";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const DEFAULT_WEEK_START_HOUR = 7;

export function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function startOfWeekMonday(date: Date) {
  const day = startOfUtcDay(date);
  const dow = day.getUTCDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(day, diff);
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function getDateKey(date: Date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayKeyInTimezone(timezone: string, reference = new Date()) {
  return getDateKeyInTimezone(reference.toISOString(), timezone);
}

export function addDaysToKey(key: string, days: number) {
  return getDateKey(addDays(parseDateKey(key), days));
}

export function addMonthsToKey(key: string, months: number) {
  const date = parseDateKey(key);
  return getDateKey(
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, date.getUTCDate())),
  );
}

export function getDateKeyInTimezone(iso: string, timezone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function getMinutesInTimezone(iso: string, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function formatCalendarTime(iso: string, timezone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDayOfMonth(dateKey: string) {
  return Number(dateKey.split("-")[2]);
}

export function formatCalendarHeader(
  focusDateKey: string,
  view: CalendarView,
  timezone?: string,
) {
  const focus = parseDateKey(focusDateKey);

  if (view === "month") {
    return `${MONTH_LABELS[focus.getUTCMonth()]} ${focus.getUTCFullYear()}`;
  }

  const weekKeys = timezone
    ? buildWeekDayKeys(focusDateKey, timezone)
    : (() => {
        const weekStart = startOfWeekMonday(focus);
        return Array.from({ length: 7 }, (_, index) =>
          getDateKey(addDays(weekStart, index)),
        );
      })();

  const weekStart = parseDateKey(weekKeys[0]);
  const weekEnd = parseDateKey(weekKeys[6]);
  const sameMonth = weekStart.getUTCMonth() === weekEnd.getUTCMonth();
  const startLabel = weekStart.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const endLabel = weekEnd.toLocaleDateString("en-US", {
    month: sameMonth ? undefined : "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${startLabel} – ${endLabel}`;
}

export function buildMonthGridKeys(focusDateKey: string) {
  const focus = parseDateKey(focusDateKey);
  const monthStart = new Date(Date.UTC(focus.getUTCFullYear(), focus.getUTCMonth(), 1, 12));
  const gridStart = startOfWeekMonday(monthStart);
  return Array.from({ length: 42 }, (_, index) => getDateKey(addDays(gridStart, index)));
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const DEFAULT_WEEK_END_HOUR = 21;
export const WEEK_HOUR_HEIGHT_PX = 48;
/** All 24 hours for Google Calendar-style week grid (0–23). */
export const FULL_DAY_HOURS = Array.from({ length: 24 }, (_, index) => index);

export function getWeekdayIndexInTimezone(dateKey: string, timezone: string): number {
  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
  }).format(parseDateKey(dateKey)) as (typeof WEEKDAY_SHORT)[number];

  const index = WEEKDAY_SHORT.indexOf(label);
  // Monday = 0 … Sunday = 6
  return index === 0 ? 6 : index - 1;
}

export function buildWeekDayKeys(focusDateKey: string, timezone: string) {
  const daysFromMonday = getWeekdayIndexInTimezone(focusDateKey, timezone);
  let mondayKey = focusDateKey;
  for (let index = 0; index < daysFromMonday; index += 1) {
    mondayKey = addDaysToKey(mondayKey, -1);
  }

  return Array.from({ length: 7 }, (_, index) => addDaysToKey(mondayKey, index));
}

export function resolveVisibleHours(
  interviews: PipelineScheduledInterview[],
  dayKeys: string[],
  displayTimezone: string,
): number[] {
  const dayKeySet = new Set(dayKeys);
  let minMinutes = DEFAULT_WEEK_START_HOUR * 60;
  let maxMinutes = DEFAULT_WEEK_END_HOUR * 60;
  let hasEventInWeek = false;

  for (const interview of interviews) {
    const dayKey = getDateKeyInTimezone(interview.scheduledAt, displayTimezone);
    if (!dayKeySet.has(dayKey)) continue;

    hasEventInWeek = true;
    const start = getMinutesInTimezone(interview.scheduledAt, displayTimezone);
    const end = start + interview.durationMinutes;
    minMinutes = Math.min(minMinutes, start);
    maxMinutes = Math.max(maxMinutes, end);
  }

  if (!hasEventInWeek) {
    return Array.from(
      { length: DEFAULT_WEEK_END_HOUR - DEFAULT_WEEK_START_HOUR + 1 },
      (_, index) => DEFAULT_WEEK_START_HOUR + index,
    );
  }

  const startHour = Math.max(0, Math.floor(minMinutes / 60) - 1);
  const endHour = Math.min(24, Math.ceil(maxMinutes / 60) + 1);
  const span = Math.max(endHour - startHour, 8);

  return Array.from({ length: span }, (_, index) => startHour + index);
}

export function formatHourLabel(hour: number) {
  if (hour === 0 || hour === 24) return "12 AM";
  if (hour === 12) return "12 PM";
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

export function groupInterviewsByDate(
  interviews: PipelineScheduledInterview[],
  displayTimezone: string,
) {
  const map = new Map<string, PipelineScheduledInterview[]>();
  for (const interview of interviews) {
    const key = getDateKeyInTimezone(interview.scheduledAt, displayTimezone);
    const list = map.get(key) ?? [];
    list.push(interview);
    map.set(key, list);
  }

  for (const list of map.values()) {
    list.sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );
  }

  return map;
}

export function isSameMonth(dayKey: string, focusDateKey: string) {
  return dayKey.slice(0, 7) === focusDateKey.slice(0, 7);
}

export function isTodayInTimezone(dayKey: string, timezone: string, reference = new Date()) {
  return dayKey === getTodayKeyInTimezone(timezone, reference);
}

export { WEEKDAY_LABELS, MONTH_LABELS };
