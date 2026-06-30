"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike, resolveTeamScope } from "@/lib/auth/scope";
import { fetchRoster, fetchTeams } from "@/lib/api/manager";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { Badge, StatusBadge } from "@/components/ui/badge";
import {
  BIDDER_ROSTER_METRICS,
  CALLER_ROSTER_METRICS,
  PROFILE_ROSTER_METRICS,
  RosterMetricsHint,
} from "@/components/team-roster/roster-metrics-hint";
import type { TeamRosterResponse, TeamSummary } from "@/types/roster";

export default function TeamRosterPage() {
  const { user } = useAuth();
  const orgWide = user ? isAdminLike(user.role) : false;
  const fixedTeamId = resolveTeamScope(user);
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [teamOptions, setTeamOptions] = useState<TeamSummary[]>([]);
  const [roster, setRoster] = useState<TeamRosterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const teamId = useMemo(() => {
    if (!orgWide) return fixedTeamId;
    return teamFilter === "all" ? null : teamFilter;
  }, [orgWide, fixedTeamId, teamFilter]);

  const loadRoster = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRoster(teamId);
      setRoster(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load roster");
      setRoster(null);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    if (!user) return;
    void loadRoster();
  }, [user, loadRoster]);

  useEffect(() => {
    if (!orgWide) return;
    void fetchTeams()
      .then(setTeamOptions)
      .catch(() => setTeamOptions([]));
  }, [orgWide]);

  const bidders = roster?.bidders ?? [];
  const callers = roster?.callers ?? [];
  const profiles = roster?.profiles ?? [];

  return (
    <>
      <PageHeader
        title="Team roster"
        description={
          orgWide
            ? "Organization-wide view of profiles, bidders, and callers. Filter by team when needed."
            : "Profiles, bidders, and callers on your team — open any row for full manager details."
        }
        action={
          <div className="flex flex-wrap items-end gap-3">
            {orgWide && (
              <div>
                <label className="mb-1 block text-xs font-medium text-content-muted">
                  Team
                </label>
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="field-select min-w-[160px]"
                >
                  <option value="all">All teams</option>
                  {teamOptions.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Link href="/team-applications">
              <Button size="sm">
                {orgWide ? "All applications" : "All team applications"}
              </Button>
            </Link>
            {!orgWide ? (
              <Link href="/users">
                <Button variant="secondary" size="sm">
                  Add member
                </Button>
              </Link>
            ) : null}
          </div>
        }
      />

      {error && (
        <p className="mb-4 text-sm text-red-500 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-content">Profiles</h3>
                  <p className="text-sm text-content-muted">
                    Bench profiles assigned to bidders
                  </p>
                </div>
                <Link href="/bench-profiles">
                  <Button variant="secondary" size="sm">
                    Manage profiles
                  </Button>
                </Link>
                <Link href="/assignments">
                  <Button variant="secondary" size="sm">
                    Edit assignments
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <RosterMetricsHint items={[...PROFILE_ROSTER_METRICS]} />
            <CardContent className="p-0">
              <DataTable>
                <Table>
                  <thead>
                    <tr>
                      <Th>Profile</Th>
                      <Th>Title</Th>
                      <Th>Assigned bidders</Th>
                      <Th>Status</Th>
                      <Th>Active apps</Th>
                      <Th>Wins</Th>
                      <Th></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles.map((profile) => (
                      <tr key={profile.id} className="hover:bg-surface-muted">
                        <Td>
                          <p className="font-medium text-content">
                            {profile.displayName}
                          </p>
                          <p className="text-xs text-content-muted">
                            {profile.providerName}
                          </p>
                        </Td>
                        <Td className="max-w-[200px] text-sm">{profile.title}</Td>
                        <Td>
                          <div className="flex flex-wrap gap-1">
                            {profile.assignedBidderIds.length === 0 ? (
                              <span className="text-xs text-content-muted">
                                Unassigned
                              </span>
                            ) : (
                              bidders
                                .filter((b) =>
                                  profile.assignedBidderIds.includes(b.id),
                                )
                                .map((b) => (
                                  <Badge key={b.id} tone="blue">
                                    {b.name.split(" ")[0]}
                                  </Badge>
                                ))
                            )}
                          </div>
                        </Td>
                        <Td>
                          <StatusBadge status={profile.status} />
                        </Td>
                        <Td>{profile.activeApplications}</Td>
                        <Td>{profile.wins}</Td>
                        <Td>
                          <Link href={`/profiles/${profile.id}`}>
                            <Button variant="ghost" size="sm">
                              View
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-content">Bidders</h3>
                  <p className="text-sm text-content-muted">
                    Team members submitting applications with assigned profiles
                  </p>
                </div>
                <Link href="/assignments">
                  <Button variant="secondary" size="sm">
                    Edit assignments
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <RosterMetricsHint items={[...BIDDER_ROSTER_METRICS]} />
            <CardContent className="p-0">
              <DataTable>
                <Table>
                  <thead>
                    <tr>
                      <Th>Bidder</Th>
                      <Th>Email</Th>
                      <Th>Team</Th>
                      <Th>Profiles</Th>
                      <Th>Active apps</Th>
                      <Th>Total apps</Th>
                      <Th></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {bidders.map((bidder) => (
                      <tr key={bidder.id} className="hover:bg-surface-muted">
                        <Td className="font-medium text-content">{bidder.name}</Td>
                        <Td className="text-sm text-content-muted">{bidder.email}</Td>
                        <Td>{bidder.teamName}</Td>
                        <Td>
                          <div className="flex flex-wrap gap-1">
                            {bidder.profiles.map((name) => (
                              <Badge key={name} tone="green">
                                {name.split(" ")[0]}
                              </Badge>
                            ))}
                          </div>
                        </Td>
                        <Td>{bidder.activeApplications}</Td>
                        <Td>{bidder.totalApplications}</Td>
                        <Td>
                          <Link href={`/team-roster/bidders/${bidder.id}`}>
                            <Button variant="ghost" size="sm">
                              View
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-content">Callers</h3>
                  <p className="text-sm text-content-muted">
                    Interview specialists conducting recruiter screens
                  </p>
                </div>
                <Link href="/interviews">
                  <Button variant="secondary" size="sm">
                    All interviews
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <RosterMetricsHint items={[...CALLER_ROSTER_METRICS]} />
            <CardContent className="p-0">
              <DataTable>
                <Table>
                  <thead>
                    <tr>
                      <Th>Caller</Th>
                      <Th>Email</Th>
                      <Th>Team</Th>
                      <Th>Scheduled</Th>
                      <Th>Pending outcomes</Th>
                      <Th>Completed</Th>
                      <Th>Pass rate</Th>
                      <Th></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {callers.map((caller) => (
                      <tr key={caller.id} className="hover:bg-surface-muted">
                        <Td className="font-medium text-content">{caller.name}</Td>
                        <Td className="text-sm text-content-muted">{caller.email}</Td>
                        <Td>{caller.teamName}</Td>
                        <Td>{caller.scheduledInterviews}</Td>
                        <Td>{caller.pendingOutcomes}</Td>
                        <Td>{caller.completedInterviews}</Td>
                        <Td>{caller.passRate}%</Td>
                        <Td>
                          <Link href={`/team-roster/callers/${caller.id}`}>
                            <Button variant="ghost" size="sm">
                              View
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
      )}
    </>
  );
}
