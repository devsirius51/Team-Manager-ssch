"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, TrendingUp } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import {
  mockApplications,
  mockInterviews,
  mockProfiles,
} from "@/lib/mock/data";
import { resolveTeamScope } from "@/lib/auth/scope";
import { fetchManagerDashboard } from "@/lib/api/dashboard";
import { useReportingDateRangeUrl } from "@/lib/dashboard/use-reporting-date-range-url";
import type { ManagerDashboardMetrics } from "@/types/dashboard";
import { DashboardDateRangeToolbar } from "@/components/dashboard/dashboard-date-range-toolbar";
import { useJobLinks } from "@/modules/job-links/job-links-context";
import { isJobLinkEligible } from "@/modules/job-links";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, roleLabel } from "@/lib/utils";
import {
  ApplicationStatus,
  InterviewOutcome,
  InterviewStatus,
  UserRole,
} from "@/types";

export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user.firstName}. Viewing as ${roleLabel(user.role)}.`}
      />
      {user.role === UserRole.BIDDER && <BidderDashboard userId={user.id} />}
      {user.role === UserRole.CALLER && <CallerDashboard userId={user.id} />}
      {user.role === UserRole.PROFILE_PROVIDER && (
        <ProviderDashboard userId={user.id} />
      )}
      {(user.role === UserRole.MANAGER ||
        user.role === UserRole.ADMIN ||
        user.role === UserRole.SUPER_ADMIN) && (
        <ManagerDashboard teamId={resolveTeamScope(user)} />
      )}
    </>
  );
}

function ManagerDashboard({ teamId }: { teamId: string | null }) {
  const orgWide = teamId === null;
  const {
    dateRange,
    setDateRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
  } = useReportingDateRangeUrl("this_week");
  const [metrics, setMetrics] = useState<ManagerDashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchManagerDashboard(
        teamId,
        dateRange,
        customFrom,
        customTo,
      );
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
      setMetrics(null);
    } finally {
      setLoading(false);
    }
  }, [teamId, dateRange, customFrom, customTo]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  if (loading && !metrics) {
    return (
      <div className="flex min-h-[280px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <p className="text-sm text-red-500 dark:text-red-400" role="alert">
        {error ?? "Dashboard unavailable"}
      </p>
    );
  }

  const pipelineEntries = Object.entries(metrics.pipelineCounts);

  return (
    <div className="space-y-4">
      <DashboardDateRangeToolbar
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        customFrom={customFrom}
        customTo={customTo}
        onCustomFromChange={setCustomFrom}
        onCustomToChange={setCustomTo}
        periodLabel={metrics.periodLabel}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Applications submitted"
          value={metrics.appliedCount}
          hint={
            metrics.uniqueJobsApplied === metrics.appliedCount
              ? `${metrics.uniqueJobsApplied} unique job${metrics.uniqueJobsApplied !== 1 ? "s" : ""} · selected period`
              : `${metrics.appliedCount} profile×job submissions across ${metrics.uniqueJobsApplied} unique jobs`
          }
          className="p-4"
        />
        <StatCard
          label="Interviews scheduled"
          value={metrics.scheduledInterviews}
          hint="Non-cancelled interviews in period, linked to period applications"
          className="p-4"
        />
        <StatCard
          label="Interview index"
          value={`${metrics.interviewRate}%`}
          hint={`${metrics.scheduledInterviews} interviews ÷ ${metrics.appliedCount} applications`}
          className="p-4"
        />
        <StatCard
          label={orgWide ? "Org capacity" : "Team capacity"}
          value={`${metrics.activeBidders} / ${metrics.activeProfiles}`}
          hint={orgWide ? "Bidders · active profiles" : "Bidders · active profiles"}
          className="p-4"
        />
      </div>

      {(metrics.needsCaller > 0 || metrics.pendingOutcomes > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {metrics.needsCaller > 0 && (
            <div className="alert-warning flex items-start gap-3 rounded-lg px-4 py-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">
                  {metrics.needsCaller} application
                  {metrics.needsCaller !== 1 ? "s" : ""} need a caller
                </p>
                <p className="mt-0.5 text-content-muted">
                  Recruiter replied but no interview assigned yet.
                </p>
                <Link
                  href="/assignments"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Go to assignments
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}
          {metrics.pendingOutcomes > 0 && (
            <div className="alert-info flex items-start gap-3 rounded-lg px-4 py-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">
                  {metrics.pendingOutcomes} interview
                  {metrics.pendingOutcomes !== 1 ? "s" : ""} awaiting outcome
                </p>
                <p className="mt-0.5 text-content-muted">
                  Completed calls still marked pending in this period.
                </p>
                <Link
                  href="/interviews?filter=needs-action"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Open interviews needing action
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">Pipeline by status</h3>
          <p className="text-sm text-content-muted">
            Scheduled interviews and offers on active profiles in this period
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-content">
                  Interview rate
                </span>
              </div>
              <span className="text-lg font-semibold text-primary">
                {metrics.interviewRate}%
              </span>
            </div>
            {pipelineEntries.map(([status, count]) => (
              <div
                key={status}
                className="flex items-center justify-between rounded-lg border border-border-muted px-3 py-2.5"
              >
                <StatusBadge status={status} />
                <span className="text-lg font-semibold text-content">{count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-content">Profile performance</h3>
              <p className="text-sm text-content-muted">
                Interview rate per active profile bidders apply with
              </p>
            </div>
            <Link href="/team-roster">
              <Button variant="secondary" size="sm">
                View roster
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {metrics.profilePerformance.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-content-muted">
              No active assigned profiles in this period.
            </p>
          ) : (
          <DataTable>
            <Table>
              <thead>
                <tr>
                  <Th>Profile</Th>
                  <Th>Assigned bidders</Th>
                  <Th>Applied</Th>
                  <Th>Interviews</Th>
                  <Th>Rate</Th>
                </tr>
              </thead>
              <tbody>
                {metrics.profilePerformance.map((row) => (
                  <tr key={row.profileId} className="hover:bg-surface-muted">
                    <Td>
                      <p className="font-medium text-content">{row.profileName}</p>
                      <p className="text-xs text-content-muted">{row.title}</p>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {row.assignedBidders.map((name) => (
                          <Badge key={name} tone="blue">
                            {name.split(" ")[0]}
                          </Badge>
                        ))}
                      </div>
                    </Td>
                    <Td className="tabular-nums">{row.appliedCount}</Td>
                    <Td className="tabular-nums">{row.scheduledInterviews}</Td>
                    <Td>
                      <span
                        className={
                          row.interviewRate >= 20
                            ? "font-semibold text-emerald-600 dark:text-emerald-400"
                            : "font-medium text-content-secondary"
                        }
                      >
                        {row.interviewRate}%
                      </span>
                    </Td>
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-content">Bidder activity</h3>
                <p className="text-sm text-content-muted">
                  Activity in selected period per bidder — applied + not explored + couldn&apos;t apply = total
                </p>
              </div>
              <Link href="/reports">
                <Button variant="secondary" size="sm">
                  Full reports
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {metrics.bidderPerformance.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-content-muted">
                No active bidders on this team.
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
                    {[...metrics.bidderPerformance]
                      .sort(
                        (a, b) =>
                          b.jobPoolStatus.applied - a.jobPoolStatus.applied,
                      )
                      .map((row) => (
                        <tr key={row.bidderId} className="hover:bg-surface-muted">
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
                          <Td className="tabular-nums">{row.jobPoolStatus.not_explored}</Td>
                          <Td className="tabular-nums text-amber-600 dark:text-amber-400">
                            {row.jobPoolStatus.could_not_apply}
                          </Td>
                          <Td className="tabular-nums">{row.interviews}</Td>
                          <Td>
                            <span
                              className={
                                row.interviewRate >= 20
                                  ? "font-semibold text-emerald-600 dark:text-emerald-400"
                                  : "font-medium text-content-secondary"
                              }
                            >
                              {row.interviewRate}%
                            </span>
                          </Td>
                          <Td className="tabular-nums">{row.wins}</Td>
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
            <h3 className="font-semibold text-content">Caller activity</h3>
            <p className="text-sm text-content-muted">
              Interviews scheduled in this period, by assigned caller
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {metrics.callerPerformance.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-content-muted">
                No active callers on this team.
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
                    {[...metrics.callerPerformance]
                      .sort(
                        (a, b) =>
                          b.scheduled + b.completed - (a.scheduled + a.completed),
                      )
                      .map((row) => (
                        <tr key={row.callerId} className="hover:bg-surface-muted">
                          <Td className="font-medium text-content">{row.name}</Td>
                          <Td className="tabular-nums">{row.scheduled}</Td>
                          <Td className="tabular-nums">{row.completed}</Td>
                          <Td className="tabular-nums">{row.passRate}%</Td>
                          <Td className="tabular-nums">{row.pendingOutcomes}</Td>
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
  );
}

function BidderDashboard({ userId }: { userId: string }) {
  const { listJobLinks } = useJobLinks();
  const myApps = mockApplications.filter((a) => a.bidderId === userId);
  const eligibleJobs = listJobLinks().filter(isJobLinkEligible);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Eligible jobs" value={eligibleJobs.length} />
        <StatCard label="My applications" value={myApps.length} />
        <StatCard
          label="In interview"
          value={
            myApps.filter((a) => a.status === ApplicationStatus.INTERVIEW_SCHEDULED)
              .length
          }
        />
        <StatCard
          label="Wins"
          value={myApps.filter((a) => a.status === ApplicationStatus.WON).length}
        />
      </div>

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">Recent applications</h3>
        </CardHeader>
        <CardContent className="p-0">
          <MiniApplicationTable rows={myApps.slice(0, 5)} />
        </CardContent>
      </Card>
    </div>
  );
}

function CallerDashboard({ userId }: { userId: string }) {
  const mine = mockInterviews.filter((i) => i.callerId === userId);
  const today = mine.filter((i) => i.status === InterviewStatus.SCHEDULED);
  const pending = mine.filter((i) => i.outcome === InterviewOutcome.PENDING);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Today's interviews" value={today.length} />
        <StatCard label="Pending outcomes" value={pending.length} />
        <StatCard label="Total assigned" value={mine.length} />
        <StatCard label="Pass rate" value="67%" hint="Last 30 days (mock)" />
      </div>

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">Upcoming interviews</h3>
        </CardHeader>
        <CardContent className="p-0">
          <MiniInterviewTable
            rows={mine.filter((i) => i.status === InterviewStatus.SCHEDULED)}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function ProviderDashboard({ userId }: { userId: string }) {
  const profile = mockProfiles.find((p) => p.providerId === userId);
  const apps = mockApplications.filter((a) => a.profileId === profile?.id);

  if (!profile) {
    return (
      <Card className="p-6">
        <p className="text-sm text-content-muted">No profile linked to your account.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active applications" value={profile.stats.activeApplications} />
        <StatCard label="Total applications" value={profile.stats.totalApplications} />
        <StatCard label="Interviews" value={profile.stats.interviews} />
        <StatCard label="Wins" value={profile.stats.wins} />
      </div>

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">
            Applications using {profile.displayName}
          </h3>
        </CardHeader>
        <CardContent className="p-0">
          <MiniApplicationTable rows={apps} />
        </CardContent>
      </Card>
    </div>
  );
}

function MiniApplicationTable({ rows }: { rows: typeof mockApplications }) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-content-muted">
        No applications yet.
      </p>
    );
  }

  return (
    <DataTable>
      <Table>
        <thead>
          <tr>
            <Th>Job</Th>
            <Th>Profile</Th>
            <Th>Status</Th>
            <Th>Updated</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-surface-muted">
              <Td>
                <Link
                  href={`/applications/${row.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {row.jobTitle}
                </Link>
                <p className="text-xs text-content-muted">{row.company}</p>
              </Td>
              <Td>{row.profileName}</Td>
              <Td>
                <StatusBadge status={row.status} />
              </Td>
              <Td className="text-content-muted">{formatDate(row.updatedAt)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </DataTable>
  );
}

function MiniInterviewTable({ rows }: { rows: typeof mockInterviews }) {
  if (!rows.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-content-muted">
        No upcoming interviews.
      </p>
    );
  }

  return (
    <DataTable>
      <Table>
        <thead>
          <tr>
            <Th>Job</Th>
            <Th>Profile</Th>
            <Th>Scheduled</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-surface-muted">
              <Td>
                <Link
                  href={`/interviews/${row.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {row.jobTitle}
                </Link>
              </Td>
              <Td>{row.profileName}</Td>
              <Td className="text-content-muted">{formatDateTime(row.scheduledAt)}</Td>
              <Td>
                <StatusBadge status={row.status} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </DataTable>
  );
}
