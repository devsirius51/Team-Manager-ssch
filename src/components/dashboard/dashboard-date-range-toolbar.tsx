"use client";

import { Calendar, ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import {
  getDefaultReportingCustomFrom,
  getDefaultReportingCustomTo,
  REPORTING_DATE_RANGE_GROUPS,
  REPORTING_DATE_RANGE_LABELS,
  type ReportingDateRange,
} from "@/lib/dashboard/date-range";
import { REPORTING_TIMEZONE_LABEL } from "@/lib/reporting/timezone";
import { cn } from "@/lib/utils";

/** @deprecated use ReportingDateRange */
export type DashboardDateRange = ReportingDateRange;

interface DashboardDateRangeToolbarProps {
  dateRange: ReportingDateRange;
  onDateRangeChange: (range: ReportingDateRange) => void;
  customFrom: string;
  customTo: string;
  onCustomFromChange: (value: string) => void;
  onCustomToChange: (value: string) => void;
  periodLabel: string;
  className?: string;
}

export function DashboardDateRangeToolbar({
  dateRange,
  onDateRangeChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  periodLabel,
  className,
}: DashboardDateRangeToolbarProps) {
  const [expanded, setExpanded] = useState(false);

  const quickRanges = useMemo(
    () =>
      REPORTING_DATE_RANGE_GROUPS.flatMap((group) => group.ranges).filter(
        (range) => range !== "custom",
      ),
    [],
  );

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface-elevated p-3 shadow-sm",
        className,
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-content-secondary">
            <Calendar className="h-4 w-4 shrink-0 text-content-subtle" />
            <span>Reporting period</span>
            <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-normal text-content-muted">
              {REPORTING_TIMEZONE_LABEL}
            </span>
          </div>
          <p className="mt-1 text-sm text-content-muted">{periodLabel}</p>
        </div>

        <div className="flex w-full flex-col gap-2 lg:w-auto lg:min-w-[220px]">
          <label className="sr-only" htmlFor="reporting-period-select">
            Select reporting period
          </label>
          <div className="relative">
            <select
              id="reporting-period-select"
              value={dateRange}
              onChange={(event) =>
                onDateRangeChange(event.target.value as ReportingDateRange)
              }
              className="field-select w-full appearance-none pr-9"
            >
              {REPORTING_DATE_RANGE_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.ranges.map((range) => (
                    <option key={range} value={range}>
                      {REPORTING_DATE_RANGE_LABELS[range]}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted" />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="text-xs font-medium text-primary hover:underline"
        >
          {expanded ? "Hide quick picks" : "Show quick picks"}
        </button>
        {!expanded ? (
          <span className="text-xs text-content-muted">
            {REPORTING_DATE_RANGE_LABELS[dateRange]}
          </span>
        ) : null}
      </div>

      {expanded ? (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          {REPORTING_DATE_RANGE_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-content-muted">
                {group.label}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.ranges.map((range) => {
                  const active = dateRange === range;
                  return (
                    <button
                      key={range}
                      type="button"
                      onClick={() => onDateRangeChange(range)}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-primary text-white shadow-sm"
                          : "bg-surface-muted text-content-muted ring-1 ring-border hover:text-content",
                      )}
                    >
                      {REPORTING_DATE_RANGE_LABELS[range]}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5 lg:hidden">
          {quickRanges.slice(0, 4).map((range) => {
            const active = dateRange === range;
            return (
              <button
                key={range}
                type="button"
                onClick={() => onDateRangeChange(range)}
                className={cn(
                  "rounded-lg px-2 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-white"
                    : "bg-surface-muted text-content-muted ring-1 ring-border",
                )}
              >
                {REPORTING_DATE_RANGE_LABELS[range]}
              </button>
            );
          })}
        </div>
      )}

      {dateRange === "custom" && (
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <label className="text-sm text-content-muted">From</label>
          <input
            type="date"
            value={customFrom}
            onChange={(event) => onCustomFromChange(event.target.value)}
            className="field-select"
          />
          <label className="text-sm text-content-muted">To</label>
          <input
            type="date"
            value={customTo}
            onChange={(event) => onCustomToChange(event.target.value)}
            className="field-select"
          />
          <p className="w-full text-xs text-content-muted">
            Custom dates use calendar days in {REPORTING_TIMEZONE_LABEL}.
          </p>
        </div>
      )}
    </div>
  );
}

export {
  getDefaultReportingCustomFrom as getDefaultDashboardCustomFrom,
  getDefaultReportingCustomTo as getDefaultDashboardCustomTo,
};
