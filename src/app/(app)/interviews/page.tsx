"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { resolveTeamScope } from "@/lib/auth/scope";
import { fetchInterviews } from "@/lib/api/interviews";
import { ApiRequestError } from "@/lib/api/client";
import { InterviewViewFilter } from "@/lib/interviews/filters";
import { useReportingDateRangeUrl } from "@/lib/dashboard/use-reporting-date-range-url";
import { JobLinkCell } from "@/components/applications/application-table-cells";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { OutcomeBadge, StatusBadge } from "@/components/ui/badge";
import { formatInterviewScheduled } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DashboardDateRangeToolbar } from "@/components/dashboard/dashboard-date-range-toolbar";
import { InterviewFieldGuide } from "@/components/interviews/interview-field-guide";
import { OutcomeReasonCell } from "@/components/interviews/outcome-reason-cell";
import { UserRole } from "@/types";
import type { InterviewListItem } from "@/types/interviews-list";

type SortOrder = "newest" | "oldest";

function parseViewFilter(value: string | null): InterviewViewFilter {
  return value === "needs-action" ? "needs-action" : "all";
}

export default function InterviewsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const teamId = resolveTeamScope(user);

  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [viewFilter, setViewFilter] = useState<InterviewViewFilter>(() =>
    parseViewFilter(searchParams.get("filter")),
  );
  const {
    dateRange,
    setDateRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
  } = useReportingDateRangeUrl("this_month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<InterviewListItem[]>([]);
  const [periodLabel, setPeriodLabel] = useState("");

  const updateViewFilter = useCallback(
    (next: InterviewViewFilter) => {
      setViewFilter(next);
      const params = new URLSearchParams(searchParams.toString());
      if (next === "needs-action") {
        params.set("filter", "needs-action");
      } else {
        params.delete("filter");
      }
      const query = params.toString();
      router.replace(query ? `/interviews?${query}` : "/interviews", {
        scroll: false,
      });
    },
    [router, searchParams],
  );

  useEffect(() => {
    setViewFilter(parseViewFilter(searchParams.get("filter")));
  }, [searchParams]);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchInterviews(teamId, dateRange, {
        viewFilter,
        sort: sortOrder,
        customFrom,
        customTo,
      });
      setRows(result.interviews);
      setPeriodLabel(result.periodLabel);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load interviews";
      setError(message);
      setRows([]);
      setPeriodLabel("");
    } finally {
      setLoading(false);
    }
  }, [teamId, dateRange, viewFilter, sortOrder, customFrom, customTo]);

  useEffect(() => {
    void loadInterviews();
  }, [loadInterviews]);

  const emptyMessage =
    viewFilter === "needs-action"
      ? "No interviews need action in this period."
      : "No interviews in this period.";

  return (
    <>
      <PageHeader
        title="Interviews"
        description={
          viewFilter === "needs-action"
            ? "Pending outcomes and interviews awaiting a next round."
            : "Scheduled and completed recruiter interviews."
        }
      />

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

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm">
          <p className="text-sm text-content-muted">
            {loading
              ? "Loading interviews…"
              : `${rows.length} interview${rows.length === 1 ? "" : "s"}${
                  viewFilter === "needs-action" ? " needing action" : " in period"
                }`}
          </p>
          <div className="flex flex-wrap gap-2">
            <select
              value={viewFilter}
              onChange={(e) =>
                updateViewFilter(e.target.value as InterviewViewFilter)
              }
              className="field-select min-w-[160px]"
              title="Show"
            >
              <option value="all">All interviews</option>
              <option value="needs-action">Needs action</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="field-select min-w-[140px]"
              title="Sort order"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        <InterviewFieldGuide />
      </div>

      {error ? (
        <p className="mb-4 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Job</Th>
              <Th>Job link</Th>
              <Th>Profile</Th>
              {user?.role !== UserRole.CALLER && <Th>Caller</Th>}
              <Th>Scheduled</Th>
              <Th>Status</Th>
              <Th>Outcome</Th>
              <Th>Reason</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <Td
                  colSpan={user?.role === UserRole.CALLER ? 9 : 10}
                  className="py-10 text-center text-sm text-content-muted"
                >
                  Loading interviews…
                </Td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <Td
                  colSpan={user?.role === UserRole.CALLER ? 9 : 10}
                  className="py-10 text-center text-sm text-content-muted"
                >
                  {emptyMessage}
                </Td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={row.id} className="hover:bg-surface-muted">
                  <Td className="text-content-muted">{index + 1}</Td>
                  <Td>
                    <p className="font-medium text-content">{row.jobTitle}</p>
                    <p className="text-xs text-content-muted">{row.company}</p>
                  </Td>
                  <Td>
                    <JobLinkCell jobId={row.jobId} jobUrl={row.jobUrl} />
                  </Td>
                  <Td>{row.profileName}</Td>
                  {user?.role !== UserRole.CALLER && <Td>{row.callerName}</Td>}
                  <Td className="whitespace-nowrap text-content-muted">
                    {formatInterviewScheduled(row.scheduledAt, row.timezone)}
                  </Td>
                  <Td>
                    <StatusBadge status={row.status} />
                  </Td>
                  <Td>
                    <OutcomeBadge outcome={row.outcome} />
                  </Td>
                  <Td>
                    <OutcomeReasonCell interview={row} />
                  </Td>
                  <Td>
                    <Link href={`/interviews/${row.id}`}>
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    </Link>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </DataTable>
    </>
  );
}
