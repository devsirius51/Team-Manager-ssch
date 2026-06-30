"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { use } from "react";
import { ExternalLink } from "lucide-react";
import { getCallerRosterDetail } from "@/lib/mock/team-roster";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { OutcomeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { OutcomeReasonCell } from "@/components/interviews/outcome-reason-cell";
import {
  DetailField,
  ManagerNotesBlock,
  RosterDetailBackLink,
} from "@/components/team-roster/roster-detail-parts";
import { formatDate, formatInterviewScheduled, roleLabel } from "@/lib/utils";

export default function CallerRosterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const detail = getCallerRosterDetail(id);
  if (!detail) notFound();

  const { user, stats, profilesCovered, recentInterviews } = detail;
  const name = `${user.firstName} ${user.lastName}`;

  return (
    <>
      <RosterDetailBackLink />

      <PageHeader
        title={name}
        description={`Caller · ${user.teamName ?? "Unassigned team"}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/interviews?filter=needs-action">
              <Button variant="secondary" size="sm">
                Needs action queue
              </Button>
            </Link>
            <Link href="/interviews">
              <Button size="sm">All interviews</Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Scheduled" value={stats.scheduled} />
        <StatCard
          label="Pending outcomes"
          value={stats.pendingOutcomes}
          hint="Needs caller update"
        />
        <StatCard
          label="Pass rate"
          value={`${stats.passRate}%`}
          hint={`${stats.passed} passed · ${stats.failed} failed`}
        />
        <StatCard
          label="Recordings uploaded"
          value={`${stats.recordingsUploaded}/${stats.completed}`}
          hint="Completed calls with YouTube link"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Contact &amp; account</h3>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField label="Email" value={user.email} />
                <DetailField label="Role" value={roleLabel(user.role)} />
                <DetailField label="Team" value={user.teamName ?? "—"} />
                <DetailField label="Primary timezone" value={detail.timezone} />
                <DetailField label="Account status">
                  <div className="mt-1">
                    <StatusBadge status={user.status} />
                  </div>
                </DetailField>
                <DetailField label="Joined" value={formatDate(detail.joinedAt)} />
                <DetailField label="Last active" value={formatDate(detail.lastActiveAt)} />
                <DetailField label="Total interviews" value={String(stats.totalInterviews)} />
                <DetailField label="Completed" value={String(stats.completed)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Profiles covered</h3>
              <p className="text-sm text-content-muted">
                Bench profiles this caller has conducted interviews for
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {profilesCovered.length === 0 ? (
                <p className="px-5 py-8 text-sm text-content-muted">
                  No interviews assigned yet.
                </p>
              ) : (
                <DataTable>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Profile</Th>
                        <Th>Title</Th>
                        <Th>Status</Th>
                        <Th></Th>
                      </tr>
                    </thead>
                    <tbody>
                      {profilesCovered.map((profile) => (
                        <tr key={profile.id} className="hover:bg-surface-muted">
                          <Td className="font-medium text-content">
                            {profile.displayName}
                          </Td>
                          <Td className="text-sm">{profile.title}</Td>
                          <Td>
                            <StatusBadge status={profile.status} />
                          </Td>
                          <Td>
                            <Link href={`/profiles/${profile.id}`}>
                              <Button variant="ghost" size="sm">
                                View profile
                              </Button>
                            </Link>
                          </Td>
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
              <h3 className="font-semibold text-content">Recent interviews</h3>
              <p className="text-sm text-content-muted">
                Outcomes, reasons, and recording links for manager review
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable>
                <Table>
                  <thead>
                    <tr>
                      <Th>Job</Th>
                      <Th>Profile</Th>
                      <Th>Scheduled</Th>
                      <Th>Outcome</Th>
                      <Th>Reason</Th>
                      <Th>Recording</Th>
                      <Th></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentInterviews.map((interview) => (
                      <tr key={interview.id} className="hover:bg-surface-muted">
                        <Td>
                          <p className="font-medium text-content">{interview.jobTitle}</p>
                          <p className="text-xs text-content-muted">{interview.company}</p>
                        </Td>
                        <Td>{interview.profileName}</Td>
                        <Td className="whitespace-nowrap text-xs text-content-muted">
                          {formatInterviewScheduled(
                            interview.scheduledAt,
                            interview.timezone,
                          )}
                        </Td>
                        <Td>
                          <OutcomeBadge outcome={interview.outcome} />
                        </Td>
                        <Td>
                          <OutcomeReasonCell interview={interview} />
                        </Td>
                        <Td>
                          {interview.recordingUrl ? (
                            <a
                              href={interview.recordingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              Watch
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-xs text-content-muted">Missing</span>
                          )}
                        </Td>
                        <Td>
                          <Link href={`/interviews/${interview.id}`}>
                            <Button variant="ghost" size="sm">
                              Open
                            </Button>
                          </Link>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </DataTable>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Quality checklist</h3>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-content-muted">Outcomes pending</span>
                <span
                  className={
                    stats.pendingOutcomes > 0
                      ? "font-medium text-amber-700 dark:text-amber-300"
                      : "font-medium text-content"
                  }
                >
                  {stats.pendingOutcomes}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Recordings missing</span>
                <span className="font-medium">
                  {Math.max(0, stats.completed - stats.recordingsUploaded)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Failed screens</span>
                <span className="font-medium">{stats.failed}</span>
              </div>
              <p className="border-t border-border-muted pt-3 text-xs text-content-muted">
                Callers should upload YouTube links within 24 hours and close pending
                outcomes after each completed call.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Manager notes</h3>
            </CardHeader>
            <CardContent>
              <ManagerNotesBlock notes={detail.managerNotes} />
              <textarea
                rows={4}
                className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={detail.managerNotes}
                placeholder="Coaching notes, availability exceptions..."
              />
              <Button variant="secondary" className="mt-3 w-full" size="sm">
                Save notes
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
