import { api } from "@/lib/api/client";
import type {
  CreateScheduledTaskInput,
  ScheduledTaskRecord,
  ScheduledTasksListResponse,
  ScheduleMemberOption,
  UpdateScheduledTaskInput,
} from "@/types/scheduled-tasks";

export function fetchScheduledTasks(from: string, to: string, assigneeId?: string) {
  const params = new URLSearchParams({ from, to });
  if (assigneeId) params.set("assigneeId", assigneeId);
  return api<ScheduledTasksListResponse>(`/scheduled-tasks?${params}`);
}

export function createScheduledTask(input: CreateScheduledTaskInput) {
  return api<{ task: ScheduledTaskRecord }>("/scheduled-tasks", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateScheduledTask(id: string, input: UpdateScheduledTaskInput) {
  return api<{ task: ScheduledTaskRecord }>(`/scheduled-tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteScheduledTask(id: string) {
  return api<{ ok: true }>(`/scheduled-tasks/${id}`, {
    method: "DELETE",
  });
}

export function fetchAssignableMembers() {
  return api<{ members: ScheduleMemberOption[] }>("/scheduled-tasks/members");
}

export function fetchReminderTasks() {
  return api<ScheduledTasksListResponse>("/scheduled-tasks/reminders");
}
