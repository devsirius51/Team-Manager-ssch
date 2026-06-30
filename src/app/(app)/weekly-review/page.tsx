"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { canApplyForJobs } from "@/lib/auth/scope";
import { fetchMyAssignedProfiles } from "@/lib/api/profiles";
import { fetchBidderProfileReport } from "@/lib/api/reports";
import { ApiRequestError } from "@/lib/api/client";
import { useReportingDateRangeUrl } from "@/lib/dashboard/use-reporting-date-range-url";
import { DashboardDateRangeToolbar } from "@/components/dashboard/dashboard-date-range-toolbar";
import { ReportMetricsChart } from "@/components/reports/report-metrics-chart";
import { JobDescriptionModal } from "@/components/reports/job-description-modal";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { formatPostedDate } from "@/lib/utils";
import type { Profile } from "@/types";
import type {
  BidderProfileReport,
  BidderReportJobRow,
} from "@/types/reports";
import { ExternalLink, UserSquare2 } from "lucide-react";

const TABLE_PAGE_SIZE = 10;

const emptyReport: BidderProfileReport = {
  profileId: "",
  profileName: "",
  periodLabel: "",
  periodStart: "",
  periodEnd: "",
  chartGranularity: "week",
  counts: {
    appliedJobs: 0,
    interviewsScheduled: 0,
    offeredJobs: 0,
  },
  chart: [],
  appliedJobs: [],
  interviewsScheduled: [],
  offeredJobs: [],
};

function ReportDetailTable({
  title,
  emptyMessage,
  rows,
  dateLabel,
  totalCount,
}: {
  title: string;
  emptyMessage: string;
  rows: BidderReportJobRow[];
  dateLabel: string;
  totalCount: number;
}) {
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<BidderReportJobRow | null>(null);
  const totalPages = Math.max(1, Math.ceil(rows.length / TABLE_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const slice = rows.slice(
    (safePage - 1) * TABLE_PAGE_SIZE,
    safePage * TABLE_PAGE_SIZE,
  );

  return (
    <>
      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">{title}</h3>
          <p className="text-sm text-content-muted">
            {totalCount} in selected period
            {rows.length < totalCount ? ` · showing ${rows.length} records` : ""}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-content-muted">{emptyMessage}</p>
          ) : (
            <DataTable>
              <Table>
                <thead>
                  <tr>
                    <Th>Role</Th>
                    <Th>Company</Th>
                    <Th>{dateLabel}</Th>
                    <Th>Job link</Th>
                    <Th className="w-[100px]">Details</Th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((row) => (
                    <tr key={`${title}-${row.id}-${row.occurredAt}`} className="hover:bg-surface-muted">
                      <Td className="font-medium">{row.jobTitle}</Td>
                      <Td>{row.company}</Td>
                      <Td className="whitespace-nowrap text-content-muted">
                        {formatPostedDate(row.occurredAt)}
                      </Td>
                      <Td>
                        <a
                          href={row.jobUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          Open
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Td>
                      <Td>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedJob(row)}
                        >
                          Details
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination
                page={safePage}
                totalPages={totalPages}
                total={rows.length}
                limit={TABLE_PAGE_SIZE}
                onPageChange={setPage}
              />
            </DataTable>
          )}
        </CardContent>
      </Card>

      <JobDescriptionModal
        open={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        jobTitle={selectedJob?.jobTitle ?? ""}
        company={selectedJob?.company ?? ""}
        jobUrl={selectedJob?.jobUrl ?? ""}
        description={selectedJob?.description ?? ""}
        techStack={selectedJob?.techStack ?? []}
      />
    </>
  );
}

export default function BidderReportsPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(true);
  const [profilesError, setProfilesError] = useState("");

  const {
    dateRange,
    setDateRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
  } = useReportingDateRangeUrl("last_6_months");
  const [profileId, setProfileId] = useState<string | null>(null);

  const [report, setReport] = useState<BidderProfileReport>(emptyReport);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  const rangeDepsRef = useRef({
    dateRange,
    customFrom,
    customTo,
  });
  const hasLoadedReportRef = useRef(false);

  const activeProfileId = profileId ?? profiles[0]?.id ?? null;

  const loadProfiles = useCallback(async () => {
    setProfilesLoading(true);
    setProfilesError("");
    try {
      const data = await fetchMyAssignedProfiles();
      setProfiles(data);
      setProfileId((current) => current ?? data[0]?.id ?? null);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load profiles";
      setProfilesError(message);
      setProfiles([]);
    } finally {
      setProfilesLoading(false);
    }
  }, []);

  const loadReport = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!activeProfileId) return;

      if (!options?.silent) {
        setReportLoading(true);
      }
      setReportError("");
      try {
        const result = await fetchBidderProfileReport(activeProfileId, dateRange, {
          customFrom: dateRange === "custom" ? customFrom : undefined,
          customTo: dateRange === "custom" ? customTo : undefined,
        });
        setReport(result);
      } catch (err) {
        const message =
          err instanceof ApiRequestError ? err.message : "Could not load report";
        setReportError(message);
        if (!options?.silent) {
          setReport(emptyReport);
        }
      } finally {
        if (!options?.silent) {
          setReportLoading(false);
        }
      }
    },
    [activeProfileId, dateRange, customFrom, customTo],
  );

  useEffect(() => {
    if (user && canApplyForJobs(user.role)) {
      void loadProfiles();
    }
  }, [user, loadProfiles]);

  useEffect(() => {
    if (!activeProfileId || !user || !canApplyForJobs(user.role)) return;

    const prev = rangeDepsRef.current;
    const onlyProfileChanged =
      hasLoadedReportRef.current &&
      prev.dateRange === dateRange &&
      prev.customFrom === customFrom &&
      prev.customTo === customTo;

    rangeDepsRef.current = { dateRange, customFrom, customTo };
    void loadReport({ silent: onlyProfileChanged }).finally(() => {
      hasLoadedReportRef.current = true;
    });
  }, [activeProfileId, dateRange, customFrom, customTo, user?.role, loadReport]);

  if (!user || !canApplyForJobs(user.role)) {
    return (
      <PageHeader
        title="Reports"
        description="This page is for team members who submit applications."
      />
    );
  }

  if (profilesLoading) {
    return (
      <>
        <PageHeader
          title="Reports"
          description="Performance reports per assigned profile."
        />
        <p className="text-sm text-content-muted">Loading your profiles…</p>
      </>
    );
  }

  if (profilesError) {
    return (
      <>
        <PageHeader
          title="Reports"
          description="Performance reports per assigned profile."
        />
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {profilesError}
        </p>
      </>
    );
  }

  if (profiles.length === 0) {
    return (
      <>
        <PageHeader
          title="Reports"
          description="Performance reports per profile — no profiles assigned yet."
        />
        <Card>
          <CardContent className="py-12 text-center text-sm text-content-muted">
            Ask your manager to assign profiles before viewing reports.
          </CardContent>
        </Card>
      </>
    );
  }

  const loading = reportLoading && report.chart.length === 0 && !reportError;

  return (
    <>
      <PageHeader
        title="Reports"
        description={`${report.profileName || profiles.find((p) => p.id === activeProfileId)?.displayName || ""} · ${report.periodLabel || "Select a period"}`}
        action={
          <Button variant="secondary" disabled title="Export coming soon">
            Export
          </Button>
        }
      />

      <div className="mb-6">
        <DashboardDateRangeToolbar
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          customFrom={customFrom}
          customTo={customTo}
          onCustomFromChange={setCustomFrom}
          onCustomToChange={setCustomTo}
          periodLabel={report.periodLabel || "Select a period"}
        />
      </div>

      <div className="mb-6 rounded-xl border border-border bg-surface-elevated p-4 shadow-sm">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-content-secondary">
            <UserSquare2 className="h-4 w-4 text-content-subtle" />
            Profile
          </div>
          <select
            value={activeProfileId ?? ""}
            onChange={(e) => setProfileId(e.target.value)}
            className="field-select min-w-[200px] text-sm font-medium"
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {reportError ? (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {reportError}
        </p>
      ) : null}

      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Applied jobs"
              value={report.counts.appliedJobs.toLocaleString()}
              hint={`Submitted ${report.periodStart} – ${report.periodEnd}`}
            />
            <StatCard
              label="Interviews scheduled"
              value={report.counts.interviewsScheduled.toLocaleString()}
              hint="Interview date within period"
            />
            <StatCard
              label="Offered jobs"
              value={report.counts.offeredJobs.toLocaleString()}
              hint="Offers won within period"
            />
          </div>

          <ReportMetricsChart
            key={`chart-${activeProfileId}-${dateRange}-${customFrom}-${customTo}`}
            data={report.chart}
            granularity={report.chartGranularity}
          />

          <div className="space-y-6">
            <ReportDetailTable
              key={`applied-${activeProfileId}-${dateRange}-${customFrom}-${customTo}`}
              title="Applied jobs"
              emptyMessage="No applications submitted in this period."
              rows={report.appliedJobs}
              dateLabel="Applied on"
              totalCount={report.counts.appliedJobs}
            />
            <ReportDetailTable
              key={`interviews-${activeProfileId}-${dateRange}-${customFrom}-${customTo}`}
              title="Interviews scheduled"
              emptyMessage="No interviews scheduled in this period."
              rows={report.interviewsScheduled}
              dateLabel="Scheduled for"
              totalCount={report.counts.interviewsScheduled}
            />
            <ReportDetailTable
              key={`offered-${activeProfileId}-${dateRange}-${customFrom}-${customTo}`}
              title="Offered jobs"
              emptyMessage="No job offers recorded in this period."
              rows={report.offeredJobs}
              dateLabel="Offered on"
              totalCount={report.counts.offeredJobs}
            />
          </div>
        </>
      )}
    </>
  );
}
