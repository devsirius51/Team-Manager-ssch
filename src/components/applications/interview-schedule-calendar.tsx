"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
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
  groupInterviewsByDate,
  isSameMonth,
  isTodayInTimezone,
  type CalendarView,
  WEEK_HOUR_HEIGHT_PX,
  WEEKDAY_LABELS,
} from "@/components/applications/interview-calendar-utils";
import { InterviewDetailModal, type AssignableCaller } from "@/components/applications/interview-detail-modal";
import { Button } from "@/components/ui/button";
import {
  buildCalendarTimezoneOptions,
  getStoredCalendarTimezone,
  getTimezoneShortName,
  storeCalendarTimezone,
} from "@/lib/timezones/calendar-timezones";
import { cn } from "@/lib/utils";
import { formatInterviewScheduled } from "@/lib/utils";
import type { PipelineScheduledInterview } from "@/types/application-pipeline";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

interface InterviewScheduleCalendarProps {
  interviews: PipelineScheduledInterview[];
  callers?: AssignableCaller[];
  onInterviewUpdate?: (interview: PipelineScheduledInterview) => void;
}

function EventChip({
  interview,
  displayTimezone,
  compact = false,
  showParticipantDetails = true,
  onSelect,
}: {
  interview: PipelineScheduledInterview;
  displayTimezone: string;
  compact?: boolean;
  showParticipantDetails?: boolean;
  onSelect: () => void;
}) {
  const unassigned = !interview.callerId;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "h-full w-full rounded-md border px-2 py-1 text-left text-xs transition-colors hover:brightness-105",
        unassigned
          ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
          : "border-primary/30 bg-primary/10 text-content",
      )}
    >
      <p className="truncate font-medium">
        {formatCalendarTime(interview.scheduledAt, displayTimezone)} · {interview.jobTitle}
      </p>
      {!compact && showParticipantDetails && (
        <p className="truncate text-[11px] opacity-80">
          {interview.profileName} · {interview.callerName}
        </p>
      )}
    </button>
  );
}

export function InterviewScheduleCalendar({
  interviews,
  callers = [],
  onInterviewUpdate,
}: InterviewScheduleCalendarProps) {
  const { user } = useAuth();
  const showParticipantDetails = user ? isManagerLike(user.role) : false;

  const [view, setView] = useState<CalendarView>("week");
  const [displayTimezone, setDisplayTimezone] = useState("America/New_York");
  const [focusDateKey, setFocusDateKey] = useState("2026-01-01");
  const [selectedInterview, setSelectedInterview] =
    useState<PipelineScheduledInterview | null>(null);
  const [timezoneReady, setTimezoneReady] = useState(false);
  const weekScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedInterview((prev) => {
      if (!prev) return prev;
      return interviews.find((row) => row.interviewId === prev.interviewId) ?? prev;
    });
  }, [interviews]);

  const handleInterviewUpdate = (updated: PipelineScheduledInterview) => {
    setSelectedInterview(updated);
    onInterviewUpdate?.(updated);
  };

  const timezoneOptions = useMemo(() => buildCalendarTimezoneOptions(), []);

  useEffect(() => {
    const stored = getStoredCalendarTimezone();
    setDisplayTimezone(stored);
    setFocusDateKey(getTodayKeyInTimezone(stored));
    setTimezoneReady(true);
  }, []);

  useEffect(() => {
    if (view !== "week" || !weekScrollRef.current) return;
    const minutes = getMinutesInTimezone(new Date().toISOString(), displayTimezone);
    const scrollTop = (minutes / 60) * WEEK_HOUR_HEIGHT_PX - WEEK_HOUR_HEIGHT_PX * 2;
    weekScrollRef.current.scrollTop = Math.max(0, scrollTop);
  }, [view, displayTimezone, focusDateKey, timezoneReady]);

  const interviewsByDate = useMemo(
    () => groupInterviewsByDate(interviews, displayTimezone),
    [interviews, displayTimezone],
  );

  const monthDayKeys = useMemo(
    () => buildMonthGridKeys(focusDateKey),
    [focusDateKey],
  );
  const weekDayKeys = useMemo(
    () => buildWeekDayKeys(focusDateKey, displayTimezone),
    [focusDateKey, displayTimezone],
  );

  function openInterview(interview: PipelineScheduledInterview) {
    setSelectedInterview(interview);
  }

  function handleTimezoneChange(nextTimezone: string) {
    setDisplayTimezone(nextTimezone);
    storeCalendarTimezone(nextTimezone);

    const nextWeekKeys = buildWeekDayKeys(focusDateKey, nextTimezone);
    const grouped = groupInterviewsByDate(interviews, nextTimezone);
    const hasVisibleInWeek = nextWeekKeys.some(
      (key) => (grouped.get(key)?.length ?? 0) > 0,
    );

    if (!hasVisibleInWeek && interviews.length > 0) {
      const upcoming = [...interviews]
        .filter((interview) => new Date(interview.scheduledAt) >= new Date())
        .sort(
          (a, b) =>
            new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
        )[0];

      if (upcoming) {
        setFocusDateKey(getDateKeyInTimezone(upcoming.scheduledAt, nextTimezone));
      }
    }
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

  if (interviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/40 px-6 py-16 text-center">
        <CalendarDays className="mb-3 h-10 w-10 text-content-subtle" />
        <p className="font-medium text-content">No scheduled interviews</p>
        <p className="mt-1 max-w-sm text-sm text-content-muted">
          When applications reach interview stage, they will appear on this calendar.
        </p>
      </div>
    );
  }

  if (!timezoneReady) {
    return (
      <p className="py-10 text-center text-sm text-content-muted">Loading calendar…</p>
    );
  }

  const timezoneLabel = getTimezoneShortName(displayTimezone);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={goToday}>
              Today
            </Button>
            <div className="flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={goPrevious}
                aria-label="Previous"
              >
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
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-content-subtle" aria-hidden />
              <label className="sr-only" htmlFor="calendar-timezone">
                Calendar timezone
              </label>
              <select
                id="calendar-timezone"
                value={displayTimezone}
                onChange={(e) => handleTimezoneChange(e.target.value)}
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

        {view === "month" ? (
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
                const dayEvents = interviewsByDate.get(dayKey) ?? [];
                const inMonth = isSameMonth(dayKey, focusDateKey);
                const today = isTodayInTimezone(dayKey, displayTimezone);

                return (
                  <div
                    key={dayKey}
                    className={cn(
                      "min-h-[110px] border-b border-r border-border p-2",
                      !inMonth && "bg-surface-muted/30",
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium",
                          today
                            ? "bg-primary text-white"
                            : inMonth
                              ? "text-content"
                              : "text-content-subtle",
                        )}
                      >
                        {formatDayOfMonth(dayKey)}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] text-content-muted">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((interview) => (
                        <EventChip
                          key={interview.interviewId}
                          interview={interview}
                          displayTimezone={displayTimezone}
                          compact
                          showParticipantDetails={showParticipantDetails}
                          onSelect={() => openInterview(interview)}
                        />
                      ))}
                      {dayEvents.length > 3 && (
                        <p className="px-1 text-[10px] text-content-muted">
                          +{dayEvents.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-sm">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border bg-surface-muted/50">
                <div className="flex items-end justify-end px-2 pb-2 text-[10px] text-content-muted">
                  {timezoneLabel}
                </div>
                {weekDayKeys.map((dayKey, index) => {
                  const today = isTodayInTimezone(dayKey, displayTimezone);
                  return (
                    <div key={dayKey} className="border-l border-border px-2 py-2 text-center">
                      <p className="text-xs font-medium uppercase text-content-muted">
                        {WEEKDAY_LABELS[index]}
                      </p>
                      <p
                        className={cn(
                          "mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold",
                          today ? "bg-primary text-white" : "text-content",
                        )}
                      >
                        {formatDayOfMonth(dayKey)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div
                ref={weekScrollRef}
                className="max-h-[min(70vh,720px)] overflow-y-auto"
              >
                <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
                  <div className="border-r border-border">
                    {FULL_DAY_HOURS.map((hour) => (
                      <div
                        key={hour}
                        className="border-b border-border px-1.5 pt-0.5 text-right text-[10px] leading-none text-content-muted"
                        style={{ height: WEEK_HOUR_HEIGHT_PX }}
                      >
                        {hour % 2 === 0 ? formatHourLabel(hour) : ""}
                      </div>
                    ))}
                  </div>

                  {weekDayKeys.map((dayKey) => {
                    const dayEvents = interviewsByDate.get(dayKey) ?? [];

                    return (
                      <div key={dayKey} className="relative border-r border-border">
                        {FULL_DAY_HOURS.map((hour) => (
                          <div
                            key={hour}
                            className="border-b border-border"
                            style={{ height: WEEK_HOUR_HEIGHT_PX }}
                          />
                        ))}
                        {dayEvents.map((interview) => {
                          const startMinutes = getMinutesInTimezone(
                            interview.scheduledAt,
                            displayTimezone,
                          );
                          const top = (startMinutes / 60) * WEEK_HOUR_HEIGHT_PX;
                          const height = Math.max(
                            28,
                            (interview.durationMinutes / 60) * WEEK_HOUR_HEIGHT_PX,
                          );

                          return (
                            <div
                              key={interview.interviewId}
                              className="absolute inset-x-0.5 z-10"
                              style={{ top, height }}
                            >
                              <EventChip
                                interview={interview}
                                displayTimezone={displayTimezone}
                                showParticipantDetails={showParticipantDetails}
                                onSelect={() => openInterview(interview)}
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
          </div>
        )}

        <div className="rounded-xl border border-border bg-surface-elevated p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-content">
            <MapPin className="h-4 w-4 text-primary" />
            Upcoming
            <span className="text-xs font-normal text-content-muted">({timezoneLabel})</span>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[...interviews]
              .sort(
                (a, b) =>
                  new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
              )
              .slice(0, 6)
              .map((interview) => (
                <li key={interview.interviewId}>
                  <button
                    type="button"
                    onClick={() => openInterview(interview)}
                    className="w-full rounded-lg border border-border px-3 py-2 text-left transition-colors hover:bg-surface-muted"
                  >
                    <p className="text-sm font-medium text-content">{interview.jobTitle}</p>
                    <p className="text-xs text-content-muted">
                      {formatInterviewScheduled(interview.scheduledAt, displayTimezone)}
                    </p>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </div>

      <InterviewDetailModal
        open={selectedInterview !== null}
        interview={selectedInterview}
        displayTimezone={displayTimezone}
        callers={callers}
        onClose={() => setSelectedInterview(null)}
        onInterviewUpdate={handleInterviewUpdate}
      />
    </>
  );
}
