"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike, resolveTeamScope } from "@/lib/auth/scope";
import { fetchTeamApplications } from "@/lib/api/team-applications";
import { fetchInterviewAssignments } from "@/lib/api/manager";
import { ApiRequestError } from "@/lib/api/client";
import {
  APPLICATION_STATUS_FILTER_LABELS,
  TEAM_APPLICATIONS_METRICS,
  type TeamApplicationFilters,
} from "@/lib/team-applications/utils";
import { useReportingDateRangeUrl } from "@/lib/dashboard/use-reporting-date-range-url";
import {
  ApplicationViewButton,
  JobLinkCell,
  ResumeUsedCell,
} from "@/components/applications/application-table-cells";
import { ScheduleInterviewModal } from "@/components/interviews/schedule-interview-modal";
import { DashboardDateRangeToolbar } from "@/components/dashboard/dashboard-date-range-toolbar";
import { RosterMetricsHint } from "@/components/team-roster/roster-metrics-hint";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatInterviewScheduled } from "@/lib/utils";
import { ApplicationStatus } from "@/types";
import type { TeamApplicationRow, TeamApplicationsResponse } from "@/types/team-applications";

const STATUS_FILTER_OPTIONS: (ApplicationStatus | "all" | "active")[] = [
  "all",
  "active",
  ApplicationStatus.SUBMITTED,
  ApplicationStatus.RECRUITER_REPLIED,
  ApplicationStatus.INTERVIEW_SCHEDULED,
  ApplicationStatus.INTERVIEW_DONE,
  ApplicationStatus.WON,
  ApplicationStatus.LOST,
  ApplicationStatus.WITHDRAWN,
];

const emptySummary = {
  total: 0,
  active: 0,
  interviewStage: 0,
  wins: 0,
  lost: 0,
};

const CLOSED_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.WON,
  ApplicationStatus.LOST,
  ApplicationStatus.WITHDRAWN,
]);

function canScheduleInterview(status: ApplicationStatus) {
  return !CLOSED_STATUSES.has(status);
}

export default function TeamApplicationsPage() {
  const { user } = useAuth();
  const teamId = resolveTeamScope(user);
  const orgWide = user ? isAdminLike(user.role) : false;

  const {
    dateRange,
    setDateRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
  } = useReportingDateRangeUrl("last_90_days");
  const [filters, setFilters] = useState<TeamApplicationFilters>({
    status: "all",
    bidderId: "all",
    profileId: "all",
    sort: "newest",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<TeamApplicationsResponse | null>(null);
  const [scheduleTarget, setScheduleTarget] = useState<TeamApplicationRow | null>(null);
  const [callers, setCallers] = useState<{ id: string; name: string }[]>([]);

  const loadApplications = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true);
    }
    setError("");
    try {
      const [result, assignments] = await Promise.all([
        fetchTeamApplications(teamId, dateRange, filters, customFrom, customTo),
        fetchInterviewAssignments(teamId),
      ]);
      setData(result);
      setCallers(
        (assignments[0]?.callers ?? []).map((caller) => ({
          id: caller.id,
          name: caller.name,
        })),
      );
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load applications";
      setError(message);
      if (!options?.silent) {
        setData(null);
        setCallers([]);
      }
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, [teamId, dateRange, filters, customFrom, customTo]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const summary = data?.summary ?? emptySummary;
  const rows = data?.applications ?? [];
  const bidders = data?.bidders ?? [];
  const profiles = data?.profiles ?? [];
  const periodLabel = data?.periodLabel ?? "";

  return (
    <>
      <PageHeader
        title={orgWide ? "All applications" : "Team applications"}
        description={
          orgWide
            ? "Every application submitted across the organization — filter by profile, bidder, status, and date."
            : "Every application your bidders submitted — filter by profile, bidder, status, and date. Open any row for full detail."
        }
      />

      {error && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <div className="mb-4 space-y-3">
        <DashboardDateRangeToolbar
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          customFrom={customFrom}
          customTo={customTo}
          onCustomFromChange={setCustomFrom}
          onCustomToChange={setCustomTo}
          periodLabel={periodLabel}
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Total in period" value={summary.total} />
          <StatCard label="Active" value={summary.active} />
          <StatCard label="Interview stage" value={summary.interviewStage} />
          <StatCard label="Wins" value={summary.wins} />
          <StatCard label="Lost" value={summary.lost} />
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm">
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Status
            </label>
            <select
              value={filters.status ?? "all"}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  status: e.target.value as TeamApplicationFilters["status"],
                })
              }
              className="field-select min-w-[160px]"
            >
              {STATUS_FILTER_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {APPLICATION_STATUS_FILTER_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Bidder
            </label>
            <select
              value={filters.bidderId ?? "all"}
              onChange={(e) =>
                setFilters({ ...filters, bidderId: e.target.value })
              }
              className="field-select min-w-[160px]"
            >
              <option value="all">All bidders</option>
              {bidders.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Profile
            </label>
            <select
              value={filters.profileId ?? "all"}
              onChange={(e) =>
                setFilters({ ...filters, profileId: e.target.value })
              }
              className="field-select min-w-[160px]"
            >
              <option value="all">All profiles</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-content-muted">
              Sort
            </label>
            <select
              value={filters.sort ?? "newest"}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  sort: e.target.value as TeamApplicationFilters["sort"],
                })
              }
              className="field-select min-w-[140px]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
          <p className="ml-auto text-sm text-content-muted">
            {loading && !data ? "Loading…" : `${rows.length} shown`}
          </p>
        </div>

        <RosterMetricsHint items={[...TEAM_APPLICATIONS_METRICS]} />
      </div>

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Job</Th>
              <Th>Job link</Th>
              <Th>Profile</Th>
              <Th>Bidder</Th>
              <Th>Resume used</Th>
              <Th>Status</Th>
              <Th>Submitted</Th>
              <Th>Updated</Th>
              <Th>Interview</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {loading && !data ? (
              <tr>
                <Td colSpan={11} className="py-10 text-center text-sm text-content-muted">
                  Loading applications…
                </Td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <Td colSpan={11} className="py-10 text-center text-sm text-content-muted">
                  No applications match your filters in this period.
                </Td>
              </tr>
            ) : (
              rows.map((app, index) => (
                <tr key={app.id} className="hover:bg-surface-muted">
                  <Td className="text-content-muted">{index + 1}</Td>
                  <Td>
                    <p className="font-medium text-content">{app.jobTitle}</p>
                    <p className="text-xs text-content-muted">{app.company}</p>
                  </Td>
                  <Td>
                    <JobLinkCell jobId={app.jobId} jobUrl={app.jobUrl} />
                  </Td>
                  <Td>{app.profileName}</Td>
                  <Td>{app.bidderName}</Td>
                  <Td>
                    <ResumeUsedCell
                      resume={app.resumeUsed}
                      jobTitle={app.jobTitle}
                      company={app.company}
                    />
                  </Td>
                  <Td>
                    <StatusBadge status={app.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-content-muted">
                    {formatDate(app.submittedAt)}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-content-muted">
                    {formatDate(app.updatedAt)}
                  </Td>
                  <Td className="max-w-[160px] text-xs text-content-muted">
                    {app.primaryInterview ? (
                      <div>
                        <p>{app.primaryInterview.callerName}</p>
                        <p className="mt-0.5">
                          {formatInterviewScheduled(
                            app.primaryInterview.scheduledAt,
                            app.primaryInterview.timezone,
                          )}
                        </p>
                      </div>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      {canScheduleInterview(app.status) ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setScheduleTarget(app)}
                        >
                          <CalendarPlus className="mr-1 h-3.5 w-3.5" />
                          Schedule
                        </Button>
                      ) : null}
                      <ApplicationViewButton id={app.id} />
                    </div>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </DataTable>

      <ScheduleInterviewModal
        application={scheduleTarget}
        open={scheduleTarget != null}
        onClose={() => setScheduleTarget(null)}
        onScheduled={() => void loadApplications({ silent: true })}
        callers={callers}
        showBidderField
      />
    </>
  );
}
