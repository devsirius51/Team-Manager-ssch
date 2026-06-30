"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { use } from "react";
import { getProfileRosterDetail } from "@/lib/mock/team-roster";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge, OutcomeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import {
  DetailField,
  ManagerNotesBlock,
  RosterDetailBackLink,
} from "@/components/team-roster/roster-detail-parts";
import { formatDate, formatInterviewScheduled } from "@/lib/utils";

export default function ProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const detail = getProfileRosterDetail(id);
  if (!detail) notFound();

  const { profile, stats, assignedBidders, recentApplications, recentInterviews } =
    detail;

  return (
    <>
      <RosterDetailBackLink label="Back to team roster" href="/team-roster" />

      <PageHeader
        title={profile.displayName}
        description={profile.title}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/assignments">
              <Button variant="secondary" size="sm">
                Assign to bidder
              </Button>
            </Link>
            <Link href="/applications">
              <Button size="sm">View applications</Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active applications" value={stats.activeApplications} />
        <StatCard label="Total applications" value={stats.totalApplications} />
        <StatCard
          label="Interview rate"
          value={`${stats.interviewRate}%`}
          hint={`${stats.interviews} interviews total`}
        />
        <StatCard label="Wins" value={stats.wins} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Profile overview</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-content-muted">{profile.summary}</p>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <Badge key={skill} tone="blue">
                    {skill}
                  </Badge>
                ))}
              </div>
              <div className="grid gap-4 border-t border-border-muted pt-4 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField label="Provider" value={profile.providerName} />
                <DetailField label="Provider email" value={detail.providerEmail} />
                <DetailField label="Status">
                  <div className="mt-1">
                    <StatusBadge status={profile.status} />
                  </div>
                </DetailField>
                <DetailField label="Projects on resume" value={String(profile.projectCount)} />
                <DetailField label="Availability" value={detail.availabilityNote} />
                {profile.linkedInUrl ? (
                  <DetailField label="LinkedIn">
                    <a
                      href={profile.linkedInUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-primary hover:underline"
                    >
                      Open profile →
                    </a>
                  </DetailField>
                ) : null}
                {profile.portfolioUrl ? (
                  <DetailField label="Portfolio">
                    <a
                      href={profile.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-primary hover:underline"
                    >
                      View portfolio →
                    </a>
                  </DetailField>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Assigned bidders</h3>
              <p className="text-sm text-content-muted">
                Who can apply using this profile in the job pool
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {assignedBidders.length === 0 ? (
                <p className="px-5 py-8 text-sm text-content-muted">
                  No bidders assigned — applications cannot be submitted with this profile.
                </p>
              ) : (
                <DataTable>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Bidder</Th>
                        <Th>Email</Th>
                        <Th></Th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignedBidders.map((bidder) => (
                        <tr key={bidder.id} className="hover:bg-surface-muted">
                          <Td className="font-medium text-content">{bidder.name}</Td>
                          <Td className="text-sm text-content-muted">{bidder.email}</Td>
                          <Td>
                            <Link href={`/team-roster/bidders/${bidder.id}`}>
                              <Button variant="ghost" size="sm">
                                View bidder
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
              <h3 className="font-semibold text-content">Recent applications</h3>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable>
                <Table>
                  <thead>
                    <tr>
                      <Th>Job</Th>
                      <Th>Bidder</Th>
                      <Th>Status</Th>
                      <Th>Resume used</Th>
                      <Th>Updated</Th>
                      <Th></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApplications.map((app) => (
                      <tr key={app.id} className="hover:bg-surface-muted">
                        <Td>
                          <p className="font-medium text-content">{app.jobTitle}</p>
                          <p className="text-xs text-content-muted">{app.company}</p>
                        </Td>
                        <Td>{app.bidderName}</Td>
                        <Td>
                          <StatusBadge status={app.status} />
                        </Td>
                        <Td className="max-w-[180px] text-xs text-content-muted">
                          {app.resumeUsed?.label ?? "—"}
                        </Td>
                        <Td className="text-sm text-content-muted">
                          {formatDate(app.updatedAt)}
                        </Td>
                        <Td>
                          <Link href={`/applications/${app.id}`}>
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

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Recent interviews</h3>
            </CardHeader>
            <CardContent className="p-0">
              {recentInterviews.length === 0 ? (
                <p className="px-5 py-8 text-sm text-content-muted">
                  No interviews scheduled for this profile yet.
                </p>
              ) : (
                <DataTable>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Job</Th>
                        <Th>Caller</Th>
                        <Th>Scheduled</Th>
                        <Th>Outcome</Th>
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
                          <Td>{interview.callerName}</Td>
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
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Utilization</h3>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-content-muted">Active pipeline</span>
                <span className="font-medium">{stats.activeApplications}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Assigned bidders</span>
                <span className="font-medium">{assignedBidders.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Lifetime wins</span>
                <span className="font-medium">{stats.wins}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Tailored resume variants</h3>
              <p className="text-sm text-content-muted">
                Labels bidders used when applying with this profile
              </p>
            </CardHeader>
            <CardContent>
              {detail.resumeVariants.length === 0 ? (
                <p className="text-sm text-content-muted">No variants recorded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {detail.resumeVariants.map((variant) => (
                    <li
                      key={variant}
                      className="rounded-lg border border-border-muted bg-surface-muted px-3 py-2 text-xs text-content-secondary"
                    >
                      {variant}
                    </li>
                  ))}
                </ul>
              )}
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
                placeholder="Scheduling constraints, role preferences, conflicts..."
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
