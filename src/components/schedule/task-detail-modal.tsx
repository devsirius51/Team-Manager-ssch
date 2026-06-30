"use client";

import { useEffect } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import {
  deleteScheduledTask,
  updateScheduledTask,
} from "@/lib/api/scheduled-tasks";
import { ApiRequestError } from "@/lib/api/client";
import { formatCalendarTime } from "@/components/applications/interview-calendar-utils";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ScheduledTaskRecord } from "@/types/scheduled-tasks";

export interface TaskDetailModalProps {
  open: boolean;
  task: ScheduledTaskRecord | null;
  onClose: () => void;
  onUpdated: () => void;
  onEdit: (task: ScheduledTaskRecord) => void;
  showAssignee?: boolean;
}

export function TaskDetailModal({
  open,
  task,
  onClose,
  onUpdated,
  onEdit,
  showAssignee = false,
}: TaskDetailModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || !task) return null;

  async function setStatus(status: "completed" | "cancelled") {
    try {
      await updateScheduledTask(task!.id, { status });
      onUpdated();
      onClose();
    } catch (err) {
      console.error(err instanceof ApiRequestError ? err.message : "Update failed");
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this task?")) return;
    try {
      await deleteScheduledTask(task!.id);
      onUpdated();
      onClose();
    } catch (err) {
      console.error(err instanceof ApiRequestError ? err.message : "Delete failed");
    }
  }

  const isDone = task.status === "completed" || task.status === "cancelled";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface-elevated p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: task.color }}
                aria-hidden
              />
              <span
                className={cn(
                  "text-xs font-semibold uppercase tracking-wide",
                  task.status === "completed"
                    ? "text-green-600 dark:text-green-400"
                    : task.status === "cancelled"
                      ? "text-content-subtle"
                      : "text-primary",
                )}
              >
                {task.status}
              </span>
            </div>
            <h2
              className={cn(
                "font-semibold text-content",
                isDone && "line-through opacity-70",
              )}
            >
              {task.title}
            </h2>
            <p className="mt-1 text-sm text-content-muted">
              {formatCalendarTime(task.scheduledAt, task.timezone)} ·{" "}
              {task.durationMinutes} min
            </p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {task.description ? (
          <p className="mb-4 whitespace-pre-wrap text-sm text-content">{task.description}</p>
        ) : null}

        {showAssignee ? (
          <p className="mb-4 text-sm text-content-muted">
            Assigned to <span className="font-medium text-content">{task.assigneeName}</span>
            {task.createdById !== task.assigneeId ? (
              <>
                {" "}
                · by {task.createdByName}
              </>
            ) : null}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {!isDone ? (
            <>
              <Button type="button" size="sm" onClick={() => void setStatus("completed")}>
                <Check className="mr-1 h-4 w-4" />
                Complete
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onEdit(task)}
              >
                <Pencil className="mr-1 h-4 w-4" />
                Edit
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void setStatus("cancelled")}
              >
                Cancel task
              </Button>
            </>
          ) : null}
          <Button type="button" variant="ghost" size="sm" onClick={() => void handleDelete()}>
            <Trash2 className="mr-1 h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
