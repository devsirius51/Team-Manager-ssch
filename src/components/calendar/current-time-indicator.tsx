"use client";

import { useEffect, useState } from "react";
import {
  formatCalendarTime,
  getMinutesInTimezone,
  getTodayKeyInTimezone,
  WEEK_HOUR_HEIGHT_PX,
} from "@/components/applications/interview-calendar-utils";

export function useCalendarNow(timezone: string) {
  const [nowIso, setNowIso] = useState(() => new Date().toISOString());

  useEffect(() => {
    const update = () => setNowIso(new Date().toISOString());
    const intervalId = window.setInterval(update, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const minutes = getMinutesInTimezone(nowIso, timezone);
  const top = (minutes / 60) * WEEK_HOUR_HEIGHT_PX;

  return {
    top,
    timeLabel: formatCalendarTime(nowIso, timezone),
    todayKey: getTodayKeyInTimezone(timezone),
  };
}

interface CalendarNowDayLineProps {
  top: number;
  timeLabel: string;
}

export function CalendarNowDayLine({ top, timeLabel }: CalendarNowDayLineProps) {
  return (
    <div
      className="group/now absolute inset-x-0 z-20 -translate-y-1/2"
      style={{ top }}
      aria-label={`Current time: ${timeLabel}`}
    >
      <div className="relative flex h-3 cursor-default items-center">
        <div className="absolute left-[-5px] h-2.5 w-2.5 rounded-full bg-red-500 shadow-sm" />
        <div className="h-0.5 w-full bg-red-500" />
        <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded bg-red-500 px-2 py-0.5 text-[10px] font-semibold leading-none text-white opacity-0 shadow-sm transition-opacity group-hover/now:opacity-100">
          {timeLabel}
        </div>
      </div>
    </div>
  );
}
