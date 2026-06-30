"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike, resolveTeamScope } from "@/lib/auth/scope";
import {
  assignInterviewCaller,
  createProfileAssignment,
  deleteProfileAssignment,
  fetchInterviewAssignments,
  fetchProfileAssignments,
} from "@/lib/api/manager";
import {
  INTERVIEW_CALLER_ASSIGNED_EVENT,
  notifyInterviewCallerAssigned,
  type InterviewCallerAssignedDetail,
} from "@/lib/assignments/events";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { formatInterviewScheduled } from "@/lib/utils";
import type {
  InterviewAssignmentRow,
  ProfileAssignmentsResponse,
} from "@/types/roster";
import { Check, Phone, Users, X } from "lucide-react";
import { UserRole } from "@/types";
import { roleLabel } from "@/lib/utils";

export default function AssignmentsPage() {
  const { user } = useAuth();
  const teamId = resolveTeamScope(user);
  const orgWide = user ? isAdminLike(user.role) : false;

  const [profileData, setProfileData] =
    useState<ProfileAssignmentsResponse | null>(null);
  const [interviewRows, setInterviewRows] = useState<InterviewAssignmentRow[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [callerDrafts, setCallerDrafts] = useState<Record<string, string>>({});
  const [profileDrafts, setProfileDrafts] = useState<Record<string, string>>({});
  const [savingCallerId, setSavingCallerId] = useState<string | null>(null);
  const [savingProfileBidderId, setSavingProfileBidderId] = useState<string | null>(
    null,
  );
  const [removingProfileKey, setRemovingProfileKey] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profiles, interviews] = await Promise.all([
        fetchProfileAssignments(teamId),
        fetchInterviewAssignments(teamId),
      ]);
      setProfileData(profiles);
      setInterviewRows(interviews);

      const drafts: Record<string, string> = {};
      interviews.forEach((row) => {
        drafts[row.interview.id] = row.hasCaller
          ? (row.interview.callerId ?? "")
          : "";
      });
      setCallerDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assignments");
      setProfileData(null);
      setInterviewRows([]);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    if (!user) return;
    void loadData();
  }, [user, loadData]);

  useEffect(() => {
    const onCallerAssigned = (event: Event) => {
      const { interviewId, callerId, callerName } = (
        event as CustomEvent<InterviewCallerAssignedDetail>
      ).detail;

      setInterviewRows((current) =>
        current.map((row) => {
          if (row.interview.id !== interviewId) return row;
          return {
            ...row,
            hasCaller: true,
            interview: {
              ...row.interview,
              callerId,
              callerName,
            },
          };
        }),
      );
      setCallerDrafts((prev) => ({ ...prev, [interviewId]: callerId }));
    };

    window.addEventListener(INTERVIEW_CALLER_ASSIGNED_EVENT, onCallerAssigned);
    return () => {
      window.removeEventListener(INTERVIEW_CALLER_ASSIGNED_EVENT, onCallerAssigned);
    };
  }, []);

  const profiles = profileData?.profiles ?? [];
  const profileRows = profileData?.bidders ?? [];
  const unassignedCount = interviewRows.filter((row) => !row.hasCaller).length;

  const showSaved = useCallback((message: string) => {
    setSavedMessage(message);
    window.setTimeout(() => setSavedMessage(null), 2500);
  }, []);

  const handleProfileAssign = async (bidderId: string) => {
    const profileId = profileDrafts[bidderId];
    if (!profileId) return;

    const profile = profiles.find((p) => p.id === profileId);
    setSavingProfileBidderId(bidderId);
    setError(null);
    try {
      await createProfileAssignment(bidderId, profileId);
      setProfileData((current) => {
        if (!current) return current;
        return {
          ...current,
          bidders: current.bidders.map((bidder) =>
            bidder.id === bidderId
              ? {
                  ...bidder,
                  assignedProfileIds: [...bidder.assignedProfileIds, profileId],
                }
              : bidder,
          ),
        };
      });
      setProfileDrafts((prev) => ({ ...prev, [bidderId]: "" }));
      showSaved(`${profile?.displayName ?? "Profile"} assigned`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign profile");
    } finally {
      setSavingProfileBidderId(null);
    }
  };

  const handleProfileRemove = async (bidderId: string, profileId: string) => {
    const removeKey = `${bidderId}:${profileId}`;
    setRemovingProfileKey(removeKey);
    setError(null);
    try {
      await deleteProfileAssignment(bidderId, profileId);
      setProfileData((current) => {
        if (!current) return current;
        return {
          ...current,
          bidders: current.bidders.map((bidder) =>
            bidder.id === bidderId
              ? {
                  ...bidder,
                  assignedProfileIds: bidder.assignedProfileIds.filter(
                    (id) => id !== profileId,
                  ),
                }
              : bidder,
          ),
        };
      });
      showSaved("Profile removed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove profile");
    } finally {
      setRemovingProfileKey(null);
    }
  };

  const handleCallerSave = async (interviewId: string) => {
    const callerId = callerDrafts[interviewId];
    if (!callerId) return;

    const row = interviewRows.find((item) => item.interview.id === interviewId);
    const caller = row?.callers.find((item) => item.id === callerId);
    if (!caller) return;

    setSavingCallerId(interviewId);
    setError(null);
    try {
      await assignInterviewCaller(interviewId, callerId);
      notifyInterviewCallerAssigned(interviewId, callerId, caller.name);
      setInterviewRows((current) =>
        current.map((item) => {
          if (item.interview.id !== interviewId) return item;
          return {
            ...item,
            hasCaller: true,
            interview: {
              ...item.interview,
              callerId,
              callerName: caller.name,
            },
          };
        }),
      );
      showSaved("Caller assigned to interview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign caller");
    } finally {
      setSavingCallerId(null);
    }
  };

  const profileRowsWithAssignments = useMemo(
    () =>
      profileRows.map((bidder) => ({
        bidder,
        assignedProfileIds: bidder.assignedProfileIds,
      })),
    [profileRows],
  );

  return (
    <>
      <PageHeader
        title="Assignments"
        description={
          orgWide
            ? "Organization-wide profile and caller assignments across all teams."
            : "Connect applicants with bench profiles and assign callers to upcoming interviews."
        }
        action={
          savedMessage ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-4 w-4" />
              {savedMessage}
            </span>
          ) : undefined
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
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard label="Active applicants" value={profileRows.length} />
            <StatCard label="Bench profiles" value={profiles.length} />
            <StatCard
              label="Unassigned interviews"
              value={unassignedCount}
              hint="Scheduled calls without a caller"
            />
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-muted">
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-content">Profile → Applicant</h3>
                    <p className="mt-1 text-sm text-content-muted">
                      Assign bench profiles to bidders, managers, and admins who submit
                      applications. Assigned profiles appear below each team member.
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {profileRowsWithAssignments.map(({ bidder, assignedProfileIds }) => {
                  const assignedProfiles = profiles.filter((p) =>
                    assignedProfileIds.includes(p.id),
                  );
                  const availableProfiles = profiles.filter(
                    (p) => !assignedProfileIds.includes(p.id),
                  );

                  return (
                    <div
                      key={bidder.id}
                      className="rounded-xl border border-border bg-surface-muted/30 p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-content">{bidder.name}</p>
                            <Badge tone="default">{roleLabel(bidder.role)}</Badge>
                          </div>
                          <p className="text-xs text-content-muted">{bidder.email}</p>
                        </div>
                        {bidder.role === UserRole.BIDDER ? (
                          <Link href={`/team-roster/bidders/${bidder.id}`}>
                            <Button variant="ghost" size="sm">
                              View bidder
                            </Button>
                          </Link>
                        ) : null}
                      </div>

                      <div className="mb-3">
                        <p className="mb-1.5 text-xs font-medium text-content-muted">
                          Assigned profiles
                        </p>
                        {assignedProfiles.length === 0 ? (
                          <p className="text-xs text-amber-700 dark:text-amber-300">
                            No profiles yet — use the dropdown below to assign one.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {assignedProfiles.map((profile) => (
                              <span
                                key={profile.id}
                                className="inline-flex items-center gap-1 rounded-full bg-primary-muted py-0.5 pl-2.5 pr-1 text-xs font-medium text-primary"
                              >
                                {profile.displayName}
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleProfileRemove(bidder.id, profile.id)
                                  }
                                  disabled={
                                    removingProfileKey === `${bidder.id}:${profile.id}`
                                  }
                                  className="rounded-full p-0.5 hover:bg-primary/20 disabled:opacity-50"
                                  aria-label={`Remove ${profile.displayName}`}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-end gap-2 border-t border-border-muted pt-3">
                        <div className="min-w-[220px] flex-1">
                          <label className="mb-1 block text-xs font-medium text-content-muted">
                            Add profile
                          </label>
                          <select
                            value={profileDrafts[bidder.id] ?? ""}
                            onChange={(e) =>
                              setProfileDrafts((prev) => ({
                                ...prev,
                                [bidder.id]: e.target.value,
                              }))
                            }
                            className="field-select w-full text-sm"
                            disabled={availableProfiles.length === 0}
                          >
                            <option value="">
                              {availableProfiles.length === 0
                                ? "All profiles assigned"
                                : "Select a profile…"}
                            </option>
                            {availableProfiles.map((profile) => (
                              <option key={profile.id} value={profile.id}>
                                {profile.displayName} — {profile.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Button
                          size="sm"
                          disabled={
                            !profileDrafts[bidder.id] ||
                            savingProfileBidderId === bidder.id
                          }
                          onClick={() => void handleProfileAssign(bidder.id)}
                        >
                          {savingProfileBidderId === bidder.id
                            ? "Saving…"
                            : "Confirm assign"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-muted">
                    <Phone className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-content">Interview → Caller</h3>
                    <p className="mt-1 text-sm text-content-muted">
                      Match each scheduled interview to an available caller on your team.
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {interviewRows.length === 0 ? (
                  <p className="px-6 py-10 text-center text-sm text-content-muted">
                    No scheduled interviews right now.
                  </p>
                ) : (
                  <DataTable>
                    <Table>
                      <thead>
                        <tr>
                          <Th>Job</Th>
                          <Th>Profile</Th>
                          <Th>Bidder</Th>
                          <Th>Scheduled</Th>
                          <Th>Current caller</Th>
                          <Th>Assign caller</Th>
                          <Th></Th>
                        </tr>
                      </thead>
                      <tbody>
                        {interviewRows.map(({ interview, application, hasCaller, callers }) => (
                          <tr key={interview.id} className="hover:bg-surface-muted">
                            <Td>
                              <p className="font-medium text-content">
                                {interview.jobTitle}
                              </p>
                              <p className="text-xs text-content-muted">
                                {interview.company}
                              </p>
                            </Td>
                            <Td>{interview.profileName}</Td>
                            <Td className="text-sm">
                              {application?.bidderName ?? "—"}
                            </Td>
                            <Td className="whitespace-nowrap text-xs text-content-muted">
                              {formatInterviewScheduled(
                                interview.scheduledAt,
                                interview.timezone,
                              )}
                            </Td>
                            <Td>
                              {hasCaller ? (
                                <Badge tone="green">{interview.callerName}</Badge>
                              ) : (
                                <Badge tone="yellow">Unassigned</Badge>
                              )}
                            </Td>
                            <Td>
                              <select
                                value={callerDrafts[interview.id] ?? ""}
                                onChange={(e) =>
                                  setCallerDrafts((prev) => ({
                                    ...prev,
                                    [interview.id]: e.target.value,
                                  }))
                                }
                                className="field-select min-w-[160px] text-sm"
                              >
                                <option value="">Select caller</option>
                                {callers.map((caller) => (
                                  <option key={caller.id} value={caller.id}>
                                    {caller.name}
                                  </option>
                                ))}
                              </select>
                            </Td>
                            <Td>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={
                                  !callerDrafts[interview.id] ||
                                  savingCallerId === interview.id ||
                                  callerDrafts[interview.id] ===
                                    (interview.callerId ?? "")
                                }
                                onClick={() => void handleCallerSave(interview.id)}
                              >
                                {savingCallerId === interview.id ? "Saving…" : "Save"}
                              </Button>
                            </Td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </DataTable>
                )}
              </CardContent>
            </Card>

            <div className="rounded-xl border border-border-muted bg-surface-muted/40 px-4 py-3 text-xs text-content-muted">
              <p>
                <strong className="font-medium text-content-secondary">Tip:</strong>{" "}
                Profile assignments control which jobs each team member can mark as applied.
                Caller assignments appear on the{" "}
                <Link href="/applications" className="text-primary hover:underline">
                  Application Pipeline
                </Link>{" "}
                calendar.
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
