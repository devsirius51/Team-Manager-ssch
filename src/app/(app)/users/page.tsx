"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike } from "@/lib/auth/scope";
import { fetchTeams } from "@/lib/api/manager";
import {
  deleteMember,
  fetchMembers,
  updateMemberStatus,
} from "@/lib/api/members";
import {
  canManageMember,
  getCreatableMemberRoles,
  getVisibleMemberSections,
  groupMembersByRole,
} from "@/lib/members/members";
import { AddMemberModal } from "@/components/members/add-member-modal";
import { EditBidderModal } from "@/components/members/edit-bidder-modal";
import { formatRatePerBid, telegramProfileUrl } from "@/lib/bidders/bidder";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { User, UserRole, UserStatus, BidderType } from "@/types";
import type { TeamSummary } from "@/types/roster";
import { Plus } from "lucide-react";

function formatCallerSkills(skills?: string[]) {
  if (!skills?.length) return "—";
  const joined = skills.join(", ");
  return joined.length > 48 ? `${joined.slice(0, 48)}…` : joined;
}

function statusBadgeTone(status: UserStatus): "green" | "yellow" | "gray" {
  if (status === UserStatus.ACTIVE) return "green";
  if (status === UserStatus.INACTIVE) return "yellow";
  return "gray";
}

export default function MembersPage() {
  const { user: actor } = useAuth();
  const creatableRoles = actor ? getCreatableMemberRoles(actor.role) : [];
  const canAddMembers = creatableRoles.length > 0;
  const memberSections = actor ? getVisibleMemberSections(actor.role) : [];
  const isOrgAdmin = actor ? isAdminLike(actor.role) : false;

  const [members, setMembers] = useState<User[]>([]);
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editBidder, setEditBidder] = useState<User | null>(null);

  const grouped = useMemo(() => groupMembersByRole(members), [members]);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMembers();
      setMembers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load members");
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!actor) return;
    void loadMembers();
    void fetchTeams()
      .then(setTeams)
      .catch(() => setTeams([]));
  }, [actor, loadMembers]);

  const showSuccess = (message: string) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(null), 4000);
  };

  const handleMemberCreated = (member: User, temporaryPassword: string) => {
    setMembers((current) => [...current, member]);
    showSuccess(
      `${member.firstName} ${member.lastName} added. Temporary password: ${temporaryPassword}`,
    );
  };

  const handlePause = async (member: User) => {
    if (!window.confirm(`Pause ${member.firstName} ${member.lastName}?`)) return;
    setError(null);
    try {
      const updated = await updateMemberStatus(member.id, UserStatus.INACTIVE);
      setMembers((current) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
      showSuccess(`${member.firstName} paused`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to pause member");
    }
  };

  const handleActivate = async (member: User) => {
    setError(null);
    try {
      const updated = await updateMemberStatus(member.id, UserStatus.ACTIVE);
      setMembers((current) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
      showSuccess(`${member.firstName} reactivated`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reactivate member");
    }
  };

  const handleDelete = async (member: User) => {
    if (
      !window.confirm(
        `Delete ${member.firstName} ${member.lastName}? This removes their login permanently.`,
      )
    ) {
      return;
    }

    setError(null);
    try {
      await deleteMember(member.id);
      setMembers((current) => current.filter((row) => row.id !== member.id));
      showSuccess(`${member.firstName} deleted`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete member");
    }
  };

  return (
    <>
      <PageHeader
        title="Members"
        description={
          isOrgAdmin
            ? "Organization members grouped by role. Add callers, bidders, and managers — super admins can also add admins."
            : "Team members grouped by role. Add callers and bidders."
        }
        action={
          canAddMembers ? (
            <Button onClick={() => setAddModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add a new Member
            </Button>
          ) : undefined
        }
      />

      {error && (
        <p className="mb-4 text-sm text-red-500 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p
          className="mb-4 text-sm text-emerald-700 dark:text-emerald-400"
          role="status"
        >
          {success}
        </p>
      )}

      {actor && canAddMembers ? (
        <AddMemberModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onCreated={handleMemberCreated}
          actor={actor}
          creatableRoles={creatableRoles}
          teams={teams}
        />
      ) : null}

      <EditBidderModal
        open={editBidder != null}
        member={editBidder}
        onClose={() => setEditBidder(null)}
        onUpdated={(updated) => {
          setMembers((current) =>
            current.map((row) => (row.id === updated.id ? updated : row)),
          );
          showSuccess(`${updated.firstName}'s bidder settings updated`);
        }}
      />

      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {memberSections.map((section) => {
            const rows = grouped[section.role];
            const isCallers = section.role === UserRole.CALLER;
            const isBidders = section.role === UserRole.BIDDER;

            return (
              <Card key={section.role}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-content">{section.title}</h3>
                      <p className="text-sm text-content-muted">
                        {rows.length} member{rows.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {rows.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-content-muted">
                      No {section.title.toLowerCase()} yet.
                    </p>
                  ) : (
                    <DataTable>
                      <Table>
                        <thead>
                          <tr>
                            <Th>Name</Th>
                            <Th>Email</Th>
                            {isCallers && (
                              <>
                                <Th>Phone</Th>
                                <Th>Country</Th>
                                <Th>Skills</Th>
                                <Th>Exp.</Th>
                                <Th>Timezone</Th>
                              </>
                            )}
                            {isBidders && (
                              <>
                                <Th>Type</Th>
                                <Th>Telegram</Th>
                                <Th>Rate / apply</Th>
                              </>
                            )}
                            <Th>Team</Th>
                            <Th>Status</Th>
                            <Th></Th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((member) => {
                            const manageable =
                              actor && canManageMember(actor, member);

                            return (
                              <tr key={member.id} className="hover:bg-surface-muted">
                                <Td className="font-medium text-content">
                                  {member.firstName} {member.lastName}
                                  {isCallers && member.linkedinUrl ? (
                                    <a
                                      href={member.linkedinUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="mt-0.5 block text-xs text-primary hover:underline"
                                    >
                                      LinkedIn
                                    </a>
                                  ) : null}
                                  {isCallers && member.managerNotes ? (
                                    <p
                                      className="mt-1 max-w-[220px] text-[11px] text-content-muted"
                                      title={member.managerNotes}
                                    >
                                      {member.managerNotes.length > 80
                                        ? `${member.managerNotes.slice(0, 80)}…`
                                        : member.managerNotes}
                                    </p>
                                  ) : null}
                                </Td>
                                <Td>{member.email}</Td>
                                {isCallers && (
                                  <>
                                    <Td className="whitespace-nowrap text-sm">
                                      {member.phone ?? "—"}
                                    </Td>
                                    <Td className="text-sm">{member.country ?? "—"}</Td>
                                    <Td className="max-w-[160px] text-sm text-content-secondary">
                                      <span title={member.mainSkills?.join(", ")}>
                                        {formatCallerSkills(member.mainSkills)}
                                      </span>
                                    </Td>
                                    <Td className="text-sm tabular-nums">
                                      {member.yearsExperience != null
                                        ? `${member.yearsExperience} yrs`
                                        : "—"}
                                    </Td>
                                    <Td className="text-sm">{member.timezone ?? "—"}</Td>
                                  </>
                                )}
                                {isBidders && (
                                  <>
                                    <Td className="text-sm capitalize">
                                      {member.bidderType === BidderType.EXTERNAL
                                        ? "External"
                                        : "Internal"}
                                    </Td>
                                    <Td className="text-sm">
                                      {member.bidderType === BidderType.EXTERNAL &&
                                      member.telegramUsername ? (
                                        <a
                                          href={
                                            telegramProfileUrl(member.telegramUsername) ??
                                            undefined
                                          }
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-primary hover:underline"
                                        >
                                          @{member.telegramUsername}
                                        </a>
                                      ) : (
                                        "—"
                                      )}
                                    </Td>
                                    <Td className="text-sm tabular-nums">
                                      {formatRatePerBid(member.ratePerBid)}
                                    </Td>
                                  </>
                                )}
                                <Td>{member.teamName ?? "—"}</Td>
                                <Td>
                                  <Badge tone={statusBadgeTone(member.status)}>
                                    {member.status}
                                  </Badge>
                                </Td>
                                <Td>
                                  {manageable ? (
                                    <div className="flex flex-wrap justify-end gap-1">
                                      {isBidders ? (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setEditBidder(member)}
                                        >
                                          Edit
                                        </Button>
                                      ) : null}
                                      {member.status === UserStatus.ACTIVE ? (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => void handlePause(member)}
                                        >
                                          Pause
                                        </Button>
                                      ) : (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => void handleActivate(member)}
                                        >
                                          Activate
                                        </Button>
                                      )}
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600 hover:text-red-700 dark:text-red-400"
                                        onClick={() => void handleDelete(member)}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-content-muted">—</span>
                                  )}
                                </Td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </Table>
                    </DataTable>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
