"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, X } from "lucide-react";
import { createScheduledTask, updateScheduledTask } from "@/lib/api/scheduled-tasks";
import { ApiRequestError } from "@/lib/api/client";
import {
  buildCalendarTimezoneOptions,
  getBrowserTimezone,
} from "@/lib/timezones/calendar-timezones";
import {
  convertLocalDateTimeBetweenTimezones,
  defaultLocalDateTimeInTimezone,
  zonedUtcIsoToLocalDateTime,
} from "@/lib/timezones/zoned-datetime";
import { Button } from "@/components/ui/button";
import type {
  ScheduleMemberOption,
  ScheduledTaskRecord,
} from "@/types/scheduled-tasks";

export interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  members: ScheduleMemberOption[];
  canAssign: boolean;
  initialDateKey?: string;
  editTask?: ScheduledTaskRecord | null;
}

export function TaskFormModal({
  open,
  onClose,
  onSaved,
  members,
  canAssign,
  initialDateKey,
  editTask,
}: TaskFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledAtLocal, setScheduledAtLocal] = useState(() =>
    defaultLocalDateTimeInTimezone(getBrowserTimezone()),
  );
  const [timezone, setTimezone] = useState(getBrowserTimezone);
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [remindMinutesBefore, setRemindMinutesBefore] = useState("15");
  const [assigneeId, setAssigneeId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const timezoneOptions = buildCalendarTimezoneOptions();

  function handleTimezoneChange(nextTimezone: string) {
    setScheduledAtLocal((current) =>
      convertLocalDateTimeBetweenTimezones(current, timezone, nextTimezone),
    );
    setTimezone(nextTimezone);
  }

  useEffect(() => {
    if (!open) return;

    if (editTask) {
      setTitle(editTask.title);
      setDescription(editTask.description ?? "");
      setTimezone(editTask.timezone);
      setScheduledAtLocal(zonedUtcIsoToLocalDateTime(editTask.scheduledAt, editTask.timezone));
      setDurationMinutes(String(editTask.durationMinutes));
      setRemindMinutesBefore(String(editTask.remindMinutesBefore));
      setAssigneeId(editTask.assigneeId);
    } else {
      setTitle("");
      setDescription("");
      const browserTz = getBrowserTimezone();
      setTimezone(browserTz);
      setDurationMinutes("30");
      setRemindMinutesBefore("15");
      setAssigneeId(members[0]?.id ?? "");
      if (initialDateKey) {
        setScheduledAtLocal(`${initialDateKey}T09:00`);
      } else {
        setScheduledAtLocal(defaultLocalDateTimeInTimezone(browserTz));
      }
    }
    setError("");
  }, [open, editTask, initialDateKey, members]);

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

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const payload = {
        title,
        description: description || null,
        scheduledAtLocal,
        timezone,
        durationMinutes: Number(durationMinutes) || 30,
        remindMinutesBefore: Number(remindMinutesBefore) || 15,
        assigneeId: canAssign && assigneeId ? assigneeId : undefined,
      };

      if (editTask) {
        await updateScheduledTask(editTask.id, payload);
      } else {
        await createScheduledTask(payload);
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to save task");
    } finally {
      setSubmitting(false);
    }
  }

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
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-surface-elevated p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2 text-primary">
              <CalendarPlus className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                {editTask ? "Edit task" : "New task"}
              </span>
            </div>
            <h2 className="font-semibold text-content">
              {editTask ? "Update schedule" : "Add to your day"}
            </h2>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="task-title">
              Title
            </label>
            <input
              id="task-title"
              className="field-input w-full"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              placeholder="Apply to 10 jobs, prep for interview…"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="task-description">
              Description
            </label>
            <textarea
              id="task-description"
              className="field-input min-h-[80px] w-full"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional details"
            />
          </div>

          {canAssign && members.length > 0 ? (
            <div>
              <label className="field-label" htmlFor="task-assignee">
                Assign to
              </label>
              <select
                id="task-assignee"
                className="field-select w-full"
                value={assigneeId}
                onChange={(event) => setAssigneeId(event.target.value)}
                disabled={Boolean(editTask)}
              >
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="task-datetime">
                Date & time
              </label>
              <input
                id="task-datetime"
                type="datetime-local"
                step="60"
                className="field-input w-full"
                value={scheduledAtLocal}
                onChange={(event) => setScheduledAtLocal(event.target.value)}
                required
              />
              <p className="mt-1 text-xs text-content-muted">
                Interpreted in the timezone selected below.
              </p>
            </div>

            <div>
              <label className="field-label" htmlFor="task-timezone">
                Timezone
              </label>
              <select
                id="task-timezone"
                className="field-select w-full"
                value={timezone}
                onChange={(event) => handleTimezoneChange(event.target.value)}
              >
                {timezoneOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="task-remind">
                Remind before (min)
              </label>
              <input
                id="task-remind"
                type="number"
                min={0}
                step={5}
                className="field-input w-full"
                value={remindMinutesBefore}
                onChange={(event) => setRemindMinutesBefore(event.target.value)}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="task-duration">
                Duration (min)
              </label>
              <input
                id="task-duration"
                type="number"
                min={15}
                step={15}
                className="field-input w-full"
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(event.target.value)}
              />
            </div>
          </div>

          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : editTask ? "Save changes" : "Add task"}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
