"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDaysToKey,
  addMonthsToKey,
  buildMonthGridKeys,
  buildWeekDayKeys,
  formatCalendarHeader,
  formatCalendarTime,
  formatDayOfMonth,
  formatHourLabel,
  FULL_DAY_HOURS,
  getDateKeyInTimezone,
  getMinutesInTimezone,
  getTodayKeyInTimezone,
  isSameMonth,
  isTodayInTimezone,
  type CalendarView,
  WEEK_HOUR_HEIGHT_PX,
  WEEKDAY_LABELS,
} from "@/components/applications/interview-calendar-utils";
import { getScheduleRangeIso, groupTasksByDate } from "@/lib/schedule/utils";
import {
  buildCalendarTimezoneOptions,
  getStoredCalendarTimezone,
  getTimezoneShortName,
  storeCalendarTimezone,
} from "@/lib/timezones/calendar-timezones";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ScheduleMemberOption, ScheduledTaskRecord } from "@/types/scheduled-tasks";
import { CalendarDays, ChevronLeft, ChevronRight, Globe, Plus } from "lucide-react";
import {
  CalendarNowDayLine,
  useCalendarNow,
} from "@/components/calendar/current-time-indicator";

interface ScheduleCalendarProps {
  tasks: ScheduledTaskRecord[];
  members: ScheduleMemberOption[];
  isOrgView: boolean;
  memberFilter: string;
  onMemberFilterChange: (memberId: string) => void;
  onSelectTask: (task: ScheduledTaskRecord) => void;
  onAddTask: (dateKey?: string) => void;
  onRangeChange: (from: string, to: string, focusDateKey: string, view: CalendarView) => void;
}

function TaskChip({
  task,
  displayTimezone,
  compact = false,
  showAssignee = false,
  weekView = false,
  onSelect,
}: {
  task: ScheduledTaskRecord;
  displayTimezone: string;
  compact?: boolean;
  showAssignee?: boolean;
  weekView?: boolean;
  onSelect: () => void;
}) {
  const done = task.status === "completed" || task.status === "cancelled";

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "h-full w-full overflow-hidden rounded-md border text-left transition-colors hover:brightness-105",
        weekView ? "flex flex-col gap-0 px-1.5 py-1 leading-tight" : "px-2 py-1 text-xs",
        done && "opacity-60",
      )}
      style={{
        borderColor: `${task.color}66`,
        backgroundColor: `${task.color}1a`,
        color: "inherit",
      }}
    >
      {weekView ? (
        <>
          <p className={cn("truncate text-[11px] font-medium", done && "line-through")}>
            {formatCalendarTime(task.scheduledAt, displayTimezone)}
          </p>
          <p className={cn("truncate text-[11px]", done && "line-through")}>{task.title}</p>
          {showAssignee ? (
            <p className="truncate text-[10px] opacity-80">{task.assigneeName}</p>
          ) : null}
        </>
      ) : (
        <>
          <p className={cn("truncate font-medium", done && "line-through")}>
            {formatCalendarTime(task.scheduledAt, displayTimezone)} · {task.title}
          </p>
          {!compact && showAssignee ? (
            <p className="truncate text-[11px] opacity-80">{task.assigneeName}</p>
          ) : null}
        </>
      )}
    </button>
  );
}

function getWeekTaskHeight(durationMinutes: number, showAssignee: boolean) {
  const durationHeight = (durationMinutes / 60) * WEEK_HOUR_HEIGHT_PX;
  const minHeight = showAssignee ? 56 : 36;
  return Math.max(durationHeight, minHeight);
}

export function ScheduleCalendar({
  tasks,
  members,
  isOrgView,
  memberFilter,
  onMemberFilterChange,
  onSelectTask,
  onAddTask,
  onRangeChange,
}: ScheduleCalendarProps) {
  const [view, setView] = useState<CalendarView>("week");
  const [displayTimezone, setDisplayTimezone] = useState("America/New_York");
  const [focusDateKey, setFocusDateKey] = useState("2026-01-01");
  const [timezoneReady, setTimezoneReady] = useState(false);
  const weekScrollRef = useRef<HTMLDivElement>(null);

  const timezoneOptions = useMemo(() => buildCalendarTimezoneOptions(), []);

  useEffect(() => {
    const stored = getStoredCalendarTimezone();
    setDisplayTimezone(stored);
    setFocusDateKey(getTodayKeyInTimezone(stored));
    setTimezoneReady(true);
  }, []);

  useEffect(() => {
    if (!timezoneReady) return;
    const range = getScheduleRangeIso(focusDateKey, view, displayTimezone);
    onRangeChange(range.from, range.to, focusDateKey, view);
  }, [focusDateKey, view, displayTimezone, timezoneReady, onRangeChange]);

  useEffect(() => {
    if (view !== "week" || !weekScrollRef.current) return;
    const minutes = getMinutesInTimezone(new Date().toISOString(), displayTimezone);
    const scrollTop = (minutes / 60) * WEEK_HOUR_HEIGHT_PX - WEEK_HOUR_HEIGHT_PX * 2;
    weekScrollRef.current.scrollTop = Math.max(0, scrollTop);
  }, [view, displayTimezone, focusDateKey, timezoneReady]);

  const tasksByDate = useMemo(
    () => groupTasksByDate(tasks, displayTimezone),
    [tasks, displayTimezone],
  );

  const monthDayKeys = useMemo(() => buildMonthGridKeys(focusDateKey), [focusDateKey]);
  const weekDayKeys = useMemo(
    () => buildWeekDayKeys(focusDateKey, displayTimezone),
    [focusDateKey, displayTimezone],
  );

  const calendarNow = useCalendarNow(displayTimezone);
  const showNowIndicator =
    timezoneReady && view === "week" && weekDayKeys.includes(calendarNow.todayKey);

  function handleTimezoneChange(nextTimezone: string) {
    setDisplayTimezone(nextTimezone);
    storeCalendarTimezone(nextTimezone);
  }

  function goToday() {
    setFocusDateKey(getTodayKeyInTimezone(displayTimezone));
  }

  function goPrevious() {
    setFocusDateKey((current) =>
      view === "month" ? addMonthsToKey(current, -1) : addDaysToKey(current, -7),
    );
  }

  function goNext() {
    setFocusDateKey((current) =>
      view === "month" ? addMonthsToKey(current, 1) : addDaysToKey(current, 7),
    );
  }

  if (!timezoneReady) {
    return (
      <p className="py-10 text-center text-sm text-content-muted">Loading calendar…</p>
    );
  }

  const timezoneLabel = getTimezoneShortName(displayTimezone);
  const todayKey = getTodayKeyInTimezone(displayTimezone);
  const todayTasks = tasksByDate.get(todayKey) ?? [];

  return (
    <div className="space-y-4">
      {isOrgView && members.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-elevated p-3">
          <span className="text-sm font-medium text-content">Team</span>
          <select
            className="field-select text-sm"
            value={memberFilter}
            onChange={(event) => onMemberFilterChange(event.target.value)}
          >
            <option value="">All members</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            {members.map((member) => (
              <span
                key={member.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: member.color }}
                />
                {member.name}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {todayTasks.length > 0 ? (
        <div className="rounded-xl border border-border bg-surface-elevated p-4 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-content">Today</h3>
          <ul className="space-y-2">
            {todayTasks.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="flex w-full items-center gap-3 rounded-lg border border-border px-3 py-2 text-left text-sm hover:bg-surface-muted/50"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: task.color }}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">{task.title}</span>
                  <span className="shrink-0 text-content-muted">
                    {formatCalendarTime(task.scheduledAt, displayTimezone)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={goToday}>
            Today
          </Button>
          <div className="flex items-center">
            <Button type="button" variant="ghost" size="sm" onClick={goPrevious} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={goNext} aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <h3 className="text-base font-semibold text-content">
            {formatCalendarHeader(focusDateKey, view, displayTimezone)}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => onAddTask()}>
            <Plus className="mr-1 h-4 w-4" />
            New task
          </Button>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-content-subtle" aria-hidden />
            <select
              value={displayTimezone}
              onChange={(event) => handleTimezoneChange(event.target.value)}
              className="field-select min-w-[180px] text-sm"
            >
              {timezoneOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span className="hidden text-xs text-content-muted sm:inline">
              Times in {timezoneLabel}
            </span>
          </div>
          <div className="flex rounded-lg border border-border p-0.5">
            {(["week", "month"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                  view === option
                    ? "bg-primary text-white"
                    : "text-content-muted hover:text-content",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/40 px-6 py-16 text-center">
          <CalendarDays className="mb-3 h-10 w-10 text-content-subtle" />
          <p className="font-medium text-content">No tasks scheduled</p>
          <p className="mt-1 max-w-sm text-sm text-content-muted">
            Add daily to-dos and get a reminder before each one.
          </p>
          <Button type="button" className="mt-4" onClick={() => onAddTask()}>
            <Plus className="mr-1 h-4 w-4" />
            Add your first task
          </Button>
        </div>
      ) : view === "month" ? (
        <div className="overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-sm">
          <div className="grid grid-cols-7 border-b border-border bg-surface-muted/50">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-content-muted"
              >
                {label}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDayKeys.map((dayKey) => {
              const dayTasks = tasksByDate.get(dayKey) ?? [];
              const inMonth = isSameMonth(dayKey, focusDateKey);
              const today = isTodayInTimezone(dayKey, displayTimezone);

              return (
                <div
                  key={dayKey}
                  className={cn(
                    "group min-h-[110px] border-b border-r border-border p-2",
                    !inMonth && "bg-surface-muted/30",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onAddTask(dayKey)}
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition-colors hover:bg-primary/10",
                        today
                          ? "bg-primary text-white"
                          : inMonth
                            ? "text-content"
                            : "text-content-subtle",
                      )}
                    >
                      {formatDayOfMonth(dayKey)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddTask(dayKey)}
                      className="opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Add task"
                    >
                      <Plus className="h-3.5 w-3.5 text-content-muted" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map((task) => (
                      <TaskChip
                        key={task.id}
                        task={task}
                        displayTimezone={displayTimezone}
                        compact
                        showAssignee={isOrgView}
                        onSelect={() => onSelectTask(task)}
                      />
                    ))}
                    {dayTasks.length > 3 ? (
                      <p className="text-[10px] text-content-muted">+{dayTasks.length - 3} more</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-sm">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border bg-surface-muted/50">
            <div />
            {weekDayKeys.map((dayKey, index) => {
              const today = isTodayInTimezone(dayKey, displayTimezone);
              return (
                <div key={dayKey} className="border-l border-border px-2 py-2 text-center">
                  <p className="text-xs font-medium uppercase text-content-muted">
                    {WEEKDAY_LABELS[index]}
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddTask(dayKey)}
                    className={cn(
                      "mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold",
                      today ? "bg-primary text-white" : "text-content",
                    )}
                  >
                    {formatDayOfMonth(dayKey)}
                  </button>
                </div>
              );
            })}
          </div>
          <div ref={weekScrollRef} className="max-h-[640px] overflow-y-auto">
            <div className="grid grid-cols-[56px_repeat(7,1fr)]">
              <div className="relative border-r border-border">
                {FULL_DAY_HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="border-b border-border pr-2 text-right text-[10px] text-content-muted"
                    style={{ height: WEEK_HOUR_HEIGHT_PX }}
                  >
                    <span className="relative -top-2">{formatHourLabel(hour)}</span>
                  </div>
                ))}
              </div>
              {weekDayKeys.map((dayKey) => {
                const dayTasks = tasksByDate.get(dayKey) ?? [];
                const isToday = isTodayInTimezone(dayKey, displayTimezone);
                return (
                  <div
                    key={dayKey}
                    className="relative border-r border-border"
                    style={{ height: FULL_DAY_HOURS.length * WEEK_HOUR_HEIGHT_PX }}
                  >
                    {FULL_DAY_HOURS.map((hour) => (
                      <div
                        key={hour}
                        className="border-b border-border/60"
                        style={{ height: WEEK_HOUR_HEIGHT_PX }}
                      />
                    ))}
                    {showNowIndicator && isToday ? (
                      <CalendarNowDayLine
                        top={calendarNow.top}
                        timeLabel={calendarNow.timeLabel}
                      />
                    ) : null}
                    {dayTasks.map((task) => {
                      const startMinutes = getMinutesInTimezone(
                        task.scheduledAt,
                        displayTimezone,
                      );
                      const top = (startMinutes / 60) * WEEK_HOUR_HEIGHT_PX;
                      const height = getWeekTaskHeight(task.durationMinutes, isOrgView);
                      return (
                        <div
                          key={task.id}
                          className="absolute inset-x-1 z-10 overflow-hidden"
                          style={{ top, height }}
                        >
                          <TaskChip
                            task={task}
                            displayTimezone={displayTimezone}
                            showAssignee={isOrgView}
                            weekView
                            onSelect={() => onSelectTask(task)}
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
