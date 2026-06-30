"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { fetchWorkTaskAssignments } from "@/lib/api/work-tasks";
import { ApiRequestError } from "@/lib/api/client";
import { WorkTaskAssignModal } from "@/components/work-tasks/work-task-assign-modal";
import { WorkTaskDetailModal } from "@/components/work-tasks/work-task-detail-modal";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import type {
  WorkTaskAssignmentRecord,
  WorkTaskAssignmentStatus,
  WorkTaskAssignmentsListResponse,
} from "@/types/work-tasks";

const STATUS_FILTERS: { value: WorkTaskAssignmentStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function formatDue(value: string | null) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return value;
  }
}

export default function WorkTasksPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<WorkTaskAssignmentRecord[]>([]);
  const [assignableMembers, setAssignableMembers] = useState<
    WorkTaskAssignmentsListResponse["assignableMembers"]
  >([]);
  const [canAssign, setCanAssign] = useState(false);
  const [isOrgView, setIsOrgView] = useState(false);
  const [statusFilter, setStatusFilter] = useState<WorkTaskAssignmentStatus | "all">("all");
  const [memberFilter, setMemberFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [assignOpen, setAssignOpen] = useState(false);
  const [selected, setSelected] = useState<WorkTaskAssignmentRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchWorkTaskAssignments({
        status: statusFilter,
        assigneeId: memberFilter || undefined,
      });
      setAssignments(result.assignments);
      setAssignableMembers(result.assignableMembers);
      setCanAssign(result.canAssign);
      setIsOrgView(result.isOrgView);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, memberFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const siblingPendingCount = useMemo(() => {
    if (!selected) return 0;
    return assignments.filter(
      (row) =>
        row.workTaskId === selected.workTaskId &&
        (row.status === "pending" || row.status === "in_progress"),
    ).length;
  }, [assignments, selected]);

  function openDetail(row: WorkTaskAssignmentRecord) {
    setSelected(row);
    setDetailOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Work tasks"
        description={
          isOrgView
            ? "Assign operational tasks to your team, track progress, and review proof."
            : "Tasks assigned to you. Upload proof when required and mark complete when done."
        }
        action={
          canAssign ? (
            <Button type="button" onClick={() => setAssignOpen(true)}>
              <Plus className="mr-1 h-4 w-4" />
              Assign task
            </Button>
          ) : undefined
        }
      />

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-muted p-1">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                statusFilter === filter.value
                  ? "bg-surface-elevated font-medium text-content shadow-sm"
                  : "text-content-muted hover:text-content"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {isOrgView && assignableMembers.length > 0 ? (
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content"
          >
            <option value="">All members</option>
            {assignableMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th>Task</Th>
              {isOrgView ? <Th>Assignee</Th> : null}
              <Th>Status</Th>
              <Th>Due</Th>
              <Th>Assigned</Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <Td colSpan={isOrgView ? 5 : 4} className="py-8 text-center text-content-muted">
                  Loading…
                </Td>
              </tr>
            ) : assignments.length === 0 ? (
              <tr>
                <Td colSpan={isOrgView ? 5 : 4} className="py-8 text-center text-content-muted">
                  No tasks found
                </Td>
              </tr>
            ) : (
              assignments.map((row) => (
                <tr
                  key={row.id}
                  className="cursor-pointer hover:bg-surface-muted/60"
                  onClick={() => openDetail(row)}
                >
                  <Td>
                    <div className="font-medium text-content">{row.title}</div>
                    {row.proofRequired ? (
                      <span className="text-xs text-amber-700 dark:text-amber-300">
                        Proof required
                      </span>
                    ) : null}
                  </Td>
                  {isOrgView ? <Td>{row.assigneeName}</Td> : null}
                  <Td>
                    <StatusBadge status={row.status} />
                  </Td>
                  <Td>{formatDue(row.dueAt)}</Td>
                  <Td className="text-content-muted">{formatDue(row.assignedAt)}</Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </DataTable>

      <WorkTaskAssignModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        onSaved={() => void load()}
        members={assignableMembers}
      />

      <WorkTaskDetailModal
        open={detailOpen}
        assignment={selected}
        onClose={() => setDetailOpen(false)}
        onUpdated={() => void load()}
        canManage={canAssign}
        isAssignee={selected ? selected.assigneeId === user?.id : false}
        showAssignee={isOrgView}
        siblingPendingCount={siblingPendingCount}
      />
    </div>
  );
}
