export type ScheduledTaskStatus = "pending" | "completed" | "cancelled";

export interface ScheduledTaskRecord {
  id: string;
  assigneeId: string;
  assigneeName: string;
  createdById: string;
  createdByName: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  timezone: string;
  durationMinutes: number;
  status: ScheduledTaskStatus;
  remindMinutesBefore: number;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleMemberOption {
  id: string;
  name: string;
  role: string;
  color: string;
}

export interface CreateScheduledTaskInput {
  title: string;
  description?: string | null;
  scheduledAtLocal: string;
  timezone: string;
  durationMinutes?: number;
  remindMinutesBefore?: number;
  assigneeId?: string;
}

export interface UpdateScheduledTaskInput {
  title?: string;
  description?: string | null;
  scheduledAtLocal?: string;
  timezone?: string;
  durationMinutes?: number;
  remindMinutesBefore?: number;
  status?: ScheduledTaskStatus;
  assigneeId?: string;
}

export interface ScheduledTasksListResponse {
  tasks: ScheduledTaskRecord[];
  members: ScheduleMemberOption[];
  isOrgView: boolean;
}
