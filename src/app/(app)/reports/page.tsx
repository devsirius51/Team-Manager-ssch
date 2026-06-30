"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike, resolveTeamScope } from "@/lib/auth/scope";
import { fetchManagerReports } from "@/lib/api/reports";
import { ApiRequestError } from "@/lib/api/client";
import { useReportingDateRangeUrl } from "@/lib/dashboard/use-reporting-date-range-url";
import { DashboardDateRangeToolbar } from "@/components/dashboard/dashboard-date-range-toolbar";
import { InterviewIndexChart } from "@/components/reports/interview-index-chart";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import type { ManagerReportsResponse } from "@/types/reports";

const emptyReport: ManagerReportsResponse = {
  report: {
    periodLabel: "",
    summary: {
      applications: 0,
      activeApplications: 0,
      interviews: 0,
      interviewRate: 0,
      wins: 0,
      lost: 0,
    },
    funnel: [],
    profiles: [],
    bidders: [],
    callers: [],
  },
  interviewIndex: {
    periodLabel: "",
    chartGranularity: "week",
    selectedBidderId: "all",
    selectedBidderName: "All bidders",
    teamIndex: 0,
    teamApplications: 0,
    teamInterviews: 0,
    index: 0,
    applications: 0,
    interviews: 0,
    chart: [],
    bidders: [],
  },
};

export default function ReportsPage() {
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
  } = useReportingDateRangeUrl("this_month");
  const [bidderFilter, setBidderFilter] = useState<"all" | string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<ManagerReportsResponse>(emptyReport);
  const rangeDepsRef = useRef({
    teamId,
    dateRange,
    customFrom,
    customTo,
  });
  const hasLoadedRef = useRef(false);

  const loadReports = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) {
        setLoading(true);
      }
      setError("");
      try {
        const result = await fetchManagerReports(teamId, dateRange, {
          customFrom,
          customTo,
          bidderId: bidderFilter,
        });
        setData(result);
      } catch (err) {
        const message =
          err instanceof ApiRequestError ? err.message : "Could not load reports";
        setError(message);
        if (!options?.silent) {
          setData(emptyReport);
        }
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [teamId, dateRange, customFrom, customTo, bidderFilter],
  );

  useEffect(() => {
    const prev = rangeDepsRef.current;
    const onlyBidderChanged =
      hasLoadedRef.current &&
      prev.teamId === teamId &&
      prev.dateRange === dateRange &&
      prev.customFrom === customFrom &&
      prev.customTo === customTo;

    rangeDepsRef.current = { teamId, dateRange, customFrom, customTo };
    void loadReports({ silent: onlyBidderChanged }).finally(() => {
      hasLoadedRef.current = true;
    });
  }, [teamId, dateRange, customFrom, customTo, bidderFilter, loadReports]);

  const report = data.report;
  const interviewIndex = data.interviewIndex;
  const funnelMax = Math.max(...report.funnel.map((row) => row.count), 1);

  return (
    <>
      <PageHeader
        title="Reports"
        description={
          orgWide
            ? "Organization-wide pipeline and performance for the selected period."
            : "Team pipeline and performance for the selected period — based on your bidders' applications and caller interviews."
        }
        action={
          <Button variant="secondary" size="sm" disabled>
            Export CSV
          </Button>
        }
      />

      <div className="mb-4">
        <DashboardDateRangeToolbar
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          customFrom={customFrom}
          customTo={customTo}
          onCustomFromChange={setCustomFrom}
          onCustomToChange={setCustomTo}
          periodLabel={report.periodLabel}
        />
      </div>

      {error ? (
        <p className="mb-4 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="flex min-h-[320px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      ) : (
        <>
          <Card className="mb-6">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-content">Interview index</h3>
                  <p className="mt-1 text-sm text-content-muted">
                    Scheduled interviews ÷ applications submitted in this period.
                    Example: 20 interviews from 500 applications = 4%.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-content-muted">
                    Bidder
                  </label>
                  <select
                    value={bidderFilter}
                    onChange={(e) => setBidderFilter(e.target.value)}
                    className="field-select min-w-[180px]"
                  >
                    <option value="all">All bidders</option>
                    {interviewIndex.bidders.map((bidder) => (
                      <option key={bidder.id} value={bidder.id}>
                        {bidder.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="mb-5 flex flex-wrap items-end gap-x-8 gap-y-3 border-b border-border-muted pb-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-content-subtle">
                    Period index
                  </p>
                  <p className="mt-0.5 text-3xl font-semibold tabular-nums tracking-tight text-content">
                    {interviewIndex.index}%
                  </p>
                </div>
                <div className="text-sm text-content-muted">
                  <span className="tabular-nums text-content">
                    {interviewIndex.interviews}
                  </span>{" "}
                  interviews ÷{" "}
                  <span className="tabular-nums text-content">
                    {interviewIndex.applications}
                  </span>{" "}
                  applications
                </div>
                {bidderFilter !== "all" && (
                  <div className="text-sm text-content-subtle">
                    Team overall{" "}
                    <span className="tabular-nums text-content-secondary">
                      {interviewIndex.teamIndex}%
                    </span>{" "}
                    · {interviewIndex.teamInterviews} ÷{" "}
                    {interviewIndex.teamApplications}
                  </div>
                )}
              </div>
              <InterviewIndexChart
                data={interviewIndex.chart}
                granularity={interviewIndex.chartGranularity}
              />
            </CardContent>
          </Card>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Applications" value={report.summary.applications} />
            <StatCard label="Active" value={report.summary.activeApplications} />
            <StatCard label="Interviews" value={report.summary.interviews} />
            <StatCard
              label="Interview index"
              value={`${report.summary.interviewRate}%`}
            />
            <StatCard label="Wins" value={report.summary.wins} />
            <StatCard label="Lost" value={report.summary.lost} />
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-content">Application funnel</h3>
                <p className="text-sm text-content-muted">
                  How applications progress through your team pipeline this period.
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {report.funnel.map((row) => (
                    <div key={row.stage} className="flex items-center gap-4">
                      <div className="w-44 shrink-0 text-sm text-content-secondary">
                        {row.stage}
                      </div>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{
                            width: `${Math.max(4, (row.count / funnelMax) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="w-10 text-right text-sm font-semibold tabular-nums text-content">
                        {row.count}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="font-semibold text-content">Profile performance</h3>
                <p className="text-sm text-content-muted">
                  Applications and interview outcomes per bench profile.
                </p>
              </CardHeader>
              <CardContent className="p-0">
                {report.profiles.length === 0 ? (
                  <p className="px-6 py-10 text-center text-sm text-content-muted">
                    No profile activity in this period.
                  </p>
                ) : (
                  <DataTable>
                    <Table>
                      <thead>
                        <tr>
                          <Th>Profile</Th>
                          <Th>Bidders</Th>
                          <Th>Applications</Th>
                          <Th>Interviews</Th>
                          <Th>Index</Th>
                          <Th>Wins</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.profiles.map((row) => (
                          <tr key={row.profileName} className="hover:bg-surface-muted">
                            <Td>
                              <p className="font-medium text-content">{row.profileName}</p>
                              <p className="text-xs text-content-muted">{row.title}</p>
                            </Td>
                            <Td className="max-w-[180px] text-sm text-content-muted">
                              {row.bidders}
                            </Td>
                            <Td>{row.applications}</Td>
                            <Td>{row.interviews}</Td>
                            <Td>{row.interviewRate}%</Td>
                            <Td>{row.wins}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </DataTable>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <h3 className="font-semibold text-content">Bidder activity</h3>
                  <p className="text-sm text-content-muted">
                    Activity in selected period per bidder — counts sum to total.
                  </p>
                </CardHeader>
                <CardContent className="p-0">
                  {report.bidders.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-content-muted">
                      No bidder activity in this period.
                    </p>
                  ) : (
                    <DataTable>
                      <Table>
                        <thead>
                          <tr>
                            <Th>Bidder</Th>
                            <Th>Assigned profile</Th>
                            <Th>Total jobs</Th>
                            <Th>Applied</Th>
                            <Th>Not explored</Th>
                            <Th>Couldn&apos;t apply</Th>
                            <Th>Interviews</Th>
                            <Th>Index</Th>
                            <Th>Wins</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.bidders.map((row) => (
                            <tr key={row.name} className="hover:bg-surface-muted">
                              <Td className="font-medium text-content">{row.name}</Td>
                              <Td className="max-w-[200px]">
                                {row.assignedProfiles.length === 0 ? (
                                  <span className="text-sm text-content-muted">—</span>
                                ) : (
                                  <div className="space-y-2">
                                    {row.assignedProfiles.map((profile) => (
                                      <div key={profile.profileId}>
                                        <p className="text-sm font-medium text-content">
                                          {profile.profileName}
                                        </p>
                                        <p className="text-xs text-content-muted">
                                          {profile.title}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </Td>
                              <Td className="tabular-nums font-medium text-content">
                                {row.jobPoolStatus.all}
                              </Td>
                              <Td className="tabular-nums text-emerald-600 dark:text-emerald-400">
                                {row.jobPoolStatus.applied}
                              </Td>
                              <Td className="tabular-nums">
                                {row.jobPoolStatus.not_explored}
                              </Td>
                              <Td className="tabular-nums text-amber-600 dark:text-amber-400">
                                {row.jobPoolStatus.could_not_apply}
                              </Td>
                              <Td>{row.interviews}</Td>
                              <Td>{row.interviewRate}%</Td>
                              <Td>{row.wins}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </DataTable>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <h3 className="font-semibold text-content">Caller quality</h3>
                  <p className="text-sm text-content-muted">
                    Interview volume and pass rate by caller.
                  </p>
                </CardHeader>
                <CardContent className="p-0">
                  {report.callers.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-content-muted">
                      No caller activity in this period.
                    </p>
                  ) : (
                    <DataTable>
                      <Table>
                        <thead>
                          <tr>
                            <Th>Caller</Th>
                            <Th>Scheduled</Th>
                            <Th>Completed</Th>
                            <Th>Pass rate</Th>
                            <Th>Pending</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.callers.map((row) => (
                            <tr key={row.name} className="hover:bg-surface-muted">
                              <Td className="font-medium text-content">{row.name}</Td>
                              <Td>{row.scheduled}</Td>
                              <Td>{row.completed}</Td>
                              <Td>{row.passRate}%</Td>
                              <Td>{row.pendingOutcomes}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </DataTable>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}
