"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { use } from "react";
import { getBidderRosterDetail } from "@/lib/mock/team-roster";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import {
  DetailField,
  ManagerNotesBlock,
  RosterDetailBackLink,
} from "@/components/team-roster/roster-detail-parts";
import { formatDate, roleLabel } from "@/lib/utils";

export default function BidderRosterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const detail = getBidderRosterDetail(id);
  if (!detail) notFound();

  const { user, stats, assignedProfiles, recentApplications } = detail;
  const name = `${user.firstName} ${user.lastName}`;

  return (
    <>
      <RosterDetailBackLink />

      <PageHeader
        title={name}
        description={`Bidder · ${user.teamName ?? "Unassigned team"}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/assignments">
              <Button variant="secondary" size="sm">
                Edit profile assignments
              </Button>
            </Link>
            <Link href="/applications">
              <Button size="sm">View pipeline</Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active applications" value={stats.activeApplications} />
        <StatCard label="Total submitted" value={stats.totalApplications} />
        <StatCard
          label="Interview rate"
          value={`${stats.interviewRate}%`}
          hint="Applications with at least one interview"
        />
        <StatCard label="Wins" value={stats.wins} hint={`${stats.lost} lost · ${stats.withdrawn} withdrawn`} />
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
                <DetailField label="Account status">
                  <div className="mt-1">
                    <StatusBadge status={user.status} />
                  </div>
                </DetailField>
                <DetailField label="Joined" value={formatDate(detail.joinedAt)} />
                <DetailField label="Last active" value={formatDate(detail.lastActiveAt)} />
                <DetailField
                  label="Weekly apply target"
                  value={`${detail.weeklyTarget} applications`}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Assigned profiles</h3>
              <p className="text-sm text-content-muted">
                Profiles this bidder may apply with — each has separate job-link status
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {assignedProfiles.length === 0 ? (
                <p className="px-5 py-8 text-sm text-content-muted">
                  No profiles assigned. Use Assignments to grant access.
                </p>
              ) : (
                <DataTable>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Profile</Th>
                        <Th>Title</Th>
                        <Th>Status</Th>
                        <Th>Active apps</Th>
                        <Th></Th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignedProfiles.map((profile) => (
                        <tr key={profile.id} className="hover:bg-surface-muted">
                          <Td className="font-medium text-content">
                            {profile.displayName}
                          </Td>
                          <Td className="text-sm">{profile.title}</Td>
                          <Td>
                            <StatusBadge status={profile.status} />
                          </Td>
                          <Td>{profile.stats.activeApplications}</Td>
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
              <h3 className="font-semibold text-content">Recent applications</h3>
              <p className="text-sm text-content-muted">
                Latest submissions across all assigned profiles
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable>
                <Table>
                  <thead>
                    <tr>
                      <Th>Job</Th>
                      <Th>Profile</Th>
                      <Th>Status</Th>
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
                        <Td>{app.profileName}</Td>
                        <Td>
                          <StatusBadge status={app.status} />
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
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Performance snapshot</h3>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-content-muted">Interviews triggered</span>
                <span className="font-medium">{stats.interviews}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-muted">Win rate (of decided)</span>
                <span className="font-medium">
                  {stats.wins + stats.lost === 0
                    ? "—"
                    : `${Math.round((stats.wins / (stats.wins + stats.lost)) * 100)}%`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 pt-2">
                {assignedProfiles.map((p) => (
                  <Badge key={p.id} tone="blue">
                    {p.displayName.split(" ")[0]}
                  </Badge>
                ))}
              </div>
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
                placeholder="Private notes for other managers..."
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
