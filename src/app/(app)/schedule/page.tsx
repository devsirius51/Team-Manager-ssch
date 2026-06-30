"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
import { fetchScheduledTasks } from "@/lib/api/scheduled-tasks";
import { ApiRequestError } from "@/lib/api/client";
import { ScheduleCalendar } from "@/components/schedule/schedule-calendar";
import { TaskDetailModal } from "@/components/schedule/task-detail-modal";
import { TaskFormModal } from "@/components/schedule/task-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import type { CalendarView } from "@/components/applications/interview-calendar-utils";
import type { ScheduleMemberOption, ScheduledTaskRecord } from "@/types/scheduled-tasks";

export default function SchedulePage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<ScheduledTaskRecord[]>([]);
  const [members, setMembers] = useState<ScheduleMemberOption[]>([]);
  const [isOrgView, setIsOrgView] = useState(false);
  const [memberFilter, setMemberFilter] = useState("");
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editTask, setEditTask] = useState<ScheduledTaskRecord | null>(null);
  const [initialDateKey, setInitialDateKey] = useState<string | undefined>();
  const [selectedTask, setSelectedTask] = useState<ScheduledTaskRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const canAssign = user ? isManagerLike(user.role) : false;

  const loadTasks = useCallback(async () => {
    if (!range) return;
    setLoading(true);
    setError("");
    try {
      const result = await fetchScheduledTasks(
        range.from,
        range.to,
        memberFilter || undefined,
      );
      setTasks(result.tasks);
      setMembers(result.members);
      setIsOrgView(result.isOrgView);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to load schedule");
    } finally {
      setLoading(false);
    }
  }, [range, memberFilter]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const handleRangeChange = useCallback(
    (from: string, to: string, _focusDateKey: string, _view: CalendarView) => {
      setRange((prev) => {
        if (prev?.from === from && prev?.to === to) return prev;
        return { from, to };
      });
    },
    [],
  );

  function openCreate(dateKey?: string) {
    setEditTask(null);
    setInitialDateKey(dateKey);
    setFormOpen(true);
  }

  function openEdit(task: ScheduledTaskRecord) {
    setDetailOpen(false);
    setEditTask(task);
    setInitialDateKey(undefined);
    setFormOpen(true);
  }

  function handleSelectTask(task: ScheduledTaskRecord) {
    setSelectedTask(task);
    setDetailOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        description="Plan daily to-dos, assign tasks to your team, and get reminders before each item."
      />

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <ScheduleCalendar
        tasks={tasks}
        members={members}
        isOrgView={isOrgView}
        memberFilter={memberFilter}
        onMemberFilterChange={setMemberFilter}
        onSelectTask={handleSelectTask}
        onAddTask={openCreate}
        onRangeChange={handleRangeChange}
      />

      {loading ? (
        <p className="text-center text-sm text-content-muted">Loading tasks…</p>
      ) : null}

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadTasks()}
        members={members}
        canAssign={canAssign}
        initialDateKey={initialDateKey}
        editTask={editTask}
      />

      <TaskDetailModal
        open={detailOpen}
        task={selectedTask}
        onClose={() => setDetailOpen(false)}
        onUpdated={() => void loadTasks()}
        onEdit={openEdit}
        showAssignee={isOrgView}
      />
    </div>
  );
}
