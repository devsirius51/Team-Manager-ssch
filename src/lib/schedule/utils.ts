import {
  addDaysToKey,
  addMonthsToKey,
  buildWeekDayKeys,
  getDateKeyInTimezone,
  parseDateKey,
} from "@/components/applications/interview-calendar-utils";
import type { ScheduledTaskRecord } from "@/types/scheduled-tasks";

export function groupTasksByDate(
  tasks: ScheduledTaskRecord[],
  displayTimezone: string,
) {
  const map = new Map<string, ScheduledTaskRecord[]>();

  for (const task of tasks) {
    if (task.status === "cancelled") continue;
    const key = getDateKeyInTimezone(task.scheduledAt, displayTimezone);
    const list = map.get(key) ?? [];
    list.push(task);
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

export function getScheduleRangeIso(
  focusDateKey: string,
  view: "month" | "week",
  timezone: string,
) {
  if (view === "week") {
    const keys = buildWeekDayKeys(focusDateKey, timezone);
    const start = new Date(parseDateKey(keys[0]).getTime() - 86400000);
    const end = new Date(parseDateKey(keys[6]).getTime() + 2 * 86400000);
    return { from: start.toISOString(), to: end.toISOString() };
  }

  const monthStartKey = `${focusDateKey.slice(0, 7)}-01`;
  const prev = addDaysToKey(monthStartKey, -7);
  const next = addMonthsToKey(monthStartKey, 1);
  const endKey = addDaysToKey(next, 14);
  return {
    from: new Date(parseDateKey(prev).getTime()).toISOString(),
    to: new Date(parseDateKey(endKey).getTime() + 86400000).toISOString(),
  };
}
