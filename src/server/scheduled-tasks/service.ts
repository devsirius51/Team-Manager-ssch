import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdminLike, isManagerLike } from "@/lib/auth/scope";
import { getMemberColor } from "@/lib/schedule/member-colors";
import { zonedLocalDateTimeToUtcIso } from "@/lib/timezones/zoned-datetime";
import { ApiError } from "@/server/http/errors";
import { User, UserRole } from "@/types";
import type {
  CreateScheduledTaskInput,
  ScheduleMemberOption,
  ScheduledTaskRecord,
  ScheduledTaskStatus,
  ScheduledTasksListResponse,
  UpdateScheduledTaskInput,
} from "@/types/scheduled-tasks";

const SCHEDULABLE_ROLES = new Set<UserRole>([
  UserRole.BIDDER,
  UserRole.CALLER,
  UserRole.MANAGER,
]);

const TASK_STATUSES = new Set<ScheduledTaskStatus>([
  "pending",
  "completed",
  "cancelled",
]);

type TaskRow = {
  id: string;
  organization_id: string;
  assignee_id: string;
  created_by_id: string;
  title: string;
  description: string | null;
  scheduled_at: string;
  timezone: string;
  duration_minutes: number;
  status: string;
  remind_minutes_before: number;
  created_at: string;
  updated_at: string;
  assignee:
    | { first_name: string; last_name: string; role: string }
    | { first_name: string; last_name: string; role: string }[]
    | null;
  creator:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
};

type ProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  team_id: string | null;
  organization_id: string;
  status: string;
};

function unwrapRelation<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function fullName(first: string, last: string) {
  return `${first} ${last}`.trim();
}

async function getActorOrganizationId(
  supabase: SupabaseClient,
  actorId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", actorId)
    .single();

  if (error || !data?.organization_id) {
    throw new ApiError(500, "Could not resolve organization");
  }

  return data.organization_id;
}

function parseScheduledAt(localDateTime: string, timezone: string): string {
  if (!localDateTime?.trim()) {
    throw new ApiError(400, "Scheduled date and time are required");
  }
  if (!timezone?.trim()) {
    throw new ApiError(400, "Timezone is required");
  }

  try {
    const iso = zonedLocalDateTimeToUtcIso(localDateTime.trim(), timezone.trim());
    if (Number.isNaN(Date.parse(iso))) {
      throw new Error("invalid");
    }
    return iso;
  } catch {
    throw new ApiError(400, "Invalid scheduled date or time");
  }
}

function mapTask(row: TaskRow): ScheduledTaskRecord {
  const assignee = unwrapRelation(row.assignee);
  const creator = unwrapRelation(row.creator);

  return {
    id: row.id,
    assigneeId: row.assignee_id,
    assigneeName: assignee ? fullName(assignee.first_name, assignee.last_name) : "Member",
    createdById: row.created_by_id,
    createdByName: creator ? fullName(creator.first_name, creator.last_name) : "Member",
    title: row.title,
    description: row.description,
    scheduledAt: row.scheduled_at,
    timezone: row.timezone,
    durationMinutes: row.duration_minutes,
    status: row.status as ScheduledTaskStatus,
    remindMinutesBefore: row.remind_minutes_before,
    color: getMemberColor(row.assignee_id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const TASK_SELECT = `
  id,
  organization_id,
  assignee_id,
  created_by_id,
  title,
  description,
  scheduled_at,
  timezone,
  duration_minutes,
  status,
  remind_minutes_before,
  created_at,
  updated_at,
  assignee:profiles!scheduled_tasks_assignee_id_fkey ( first_name, last_name, role ),
  creator:profiles!scheduled_tasks_created_by_id_fkey ( first_name, last_name )
`;

async function loadProfile(
  supabase: SupabaseClient,
  profileId: string,
): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, role, team_id, organization_id, status")
    .eq("id", profileId)
    .maybeSingle();

  if (error) throw error;
  return data as ProfileRow | null;
}

async function assertCanAssignTo(
  actor: User,
  assignee: ProfileRow,
  organizationId: string,
) {
  if (assignee.organization_id !== organizationId) {
    throw new ApiError(400, "Member not found in your organization");
  }
  if (assignee.status !== "active") {
    throw new ApiError(400, "Member is not active");
  }
  if (!SCHEDULABLE_ROLES.has(assignee.role as UserRole)) {
    throw new ApiError(400, "Tasks can only be assigned to bidders, callers, or managers");
  }

  if (actor.id === assignee.id) return;

  if (!isManagerLike(actor.role)) {
    throw new ApiError(403, "You can only create tasks for yourself");
  }

  if (actor.role === UserRole.MANAGER) {
    if (!actor.teamId || assignee.team_id !== actor.teamId) {
      throw new ApiError(403, "You can only assign tasks to your team");
    }
  }
}

async function listScheduleMembers(
  supabase: SupabaseClient,
  actor: User,
  organizationId: string,
): Promise<ScheduleMemberOption[]> {
  let query = supabase
    .from("profiles")
    .select("id, first_name, last_name, role, team_id")
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .in("role", [...SCHEDULABLE_ROLES]);

  if (actor.role === UserRole.MANAGER && actor.teamId) {
    query = query.eq("team_id", actor.teamId);
  }

  const { data, error } = await query.order("last_name").order("first_name");
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    name: fullName(row.first_name, row.last_name),
    role: row.role,
    color: getMemberColor(row.id),
  }));
}

async function createAssignmentNotification(
  supabase: SupabaseClient,
  organizationId: string,
  assigneeId: string,
  actorName: string,
  title: string,
  taskId: string,
) {
  if (!assigneeId) return;

  await supabase.from("notifications").insert({
    organization_id: organizationId,
    user_id: assigneeId,
    type: "task_assigned",
    title: "New task assigned",
    body: `${actorName} assigned you: ${title}`,
    entity_type: "scheduled_task",
    entity_id: taskId,
  });
}

export async function listScheduledTasks(
  supabase: SupabaseClient,
  actor: User,
  options: { from: string; to: string; assigneeId?: string | null },
): Promise<ScheduledTasksListResponse> {
  if (!SCHEDULABLE_ROLES.has(actor.role) && !isManagerLike(actor.role)) {
    throw new ApiError(403, "Forbidden");
  }

  const organizationId = await getActorOrganizationId(supabase, actor.id);
  const isOrgView = isManagerLike(actor.role);

  let query = supabase
    .from("scheduled_tasks")
    .select(TASK_SELECT)
    .eq("organization_id", organizationId)
    .gte("scheduled_at", options.from)
    .lte("scheduled_at", options.to)
    .order("scheduled_at", { ascending: true });

  if (isOrgView) {
    if (options.assigneeId) {
      query = query.eq("assignee_id", options.assigneeId);
    } else if (actor.role === UserRole.MANAGER && actor.teamId) {
      const members = await listScheduleMembers(supabase, actor, organizationId);
      const memberIds = members.map((member) => member.id);
      if (memberIds.length === 0) {
        return { tasks: [], members: [], isOrgView: true };
      }
      query = query.in("assignee_id", memberIds);
    }
  } else {
    query = query.eq("assignee_id", actor.id);
  }

  const [tasksResult, members] = await Promise.all([
    query,
    isOrgView ? listScheduleMembers(supabase, actor, organizationId) : Promise.resolve([]),
  ]);

  if (tasksResult.error) throw tasksResult.error;

  return {
    tasks: (tasksResult.data as TaskRow[]).map(mapTask),
    members,
    isOrgView,
  };
}

export async function createScheduledTask(
  supabase: SupabaseClient,
  actor: User,
  input: CreateScheduledTaskInput,
): Promise<ScheduledTaskRecord> {
  const title = input.title?.trim();
  if (!title) throw new ApiError(400, "Title is required");

  if (!SCHEDULABLE_ROLES.has(actor.role) && !isManagerLike(actor.role)) {
    throw new ApiError(403, "Forbidden");
  }

  const organizationId = await getActorOrganizationId(supabase, actor.id);
  const assigneeId = input.assigneeId?.trim() || actor.id;
  const assignee = await loadProfile(supabase, assigneeId);
  if (!assignee) throw new ApiError(404, "Assignee not found");

  await assertCanAssignTo(actor, assignee, organizationId);

  const scheduledAt = parseScheduledAt(input.scheduledAtLocal, input.timezone);
  const durationMinutes =
    input.durationMinutes != null && input.durationMinutes > 0
      ? Math.round(input.durationMinutes)
      : 30;
  const remindMinutesBefore =
    input.remindMinutesBefore != null && input.remindMinutesBefore >= 0
      ? Math.round(input.remindMinutesBefore)
      : 15;

  const { data, error } = await supabase
    .from("scheduled_tasks")
    .insert({
      organization_id: organizationId,
      assignee_id: assigneeId,
      created_by_id: actor.id,
      title,
      description: input.description?.trim() || null,
      scheduled_at: scheduledAt,
      timezone: input.timezone.trim(),
      duration_minutes: durationMinutes,
      remind_minutes_before: remindMinutesBefore,
      status: "pending",
    })
    .select(TASK_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to create task");
  }

  if (assigneeId !== actor.id) {
    const actorProfile = await loadProfile(supabase, actor.id);
    const actorName = actorProfile
      ? fullName(actorProfile.first_name, actorProfile.last_name)
      : "Someone";
    await createAssignmentNotification(
      supabase,
      organizationId,
      assigneeId,
      actorName,
      title,
      data.id,
    );
  }

  return mapTask(data as TaskRow);
}

export async function updateScheduledTask(
  supabase: SupabaseClient,
  actor: User,
  taskId: string,
  input: UpdateScheduledTaskInput,
): Promise<ScheduledTaskRecord> {
  const organizationId = await getActorOrganizationId(supabase, actor.id);

  const { data: existing, error: loadError } = await supabase
    .from("scheduled_tasks")
    .select(TASK_SELECT)
    .eq("id", taskId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (loadError) throw loadError;
  if (!existing) throw new ApiError(404, "Task not found");

  const row = existing as TaskRow;
  const canEdit =
    row.assignee_id === actor.id ||
    row.created_by_id === actor.id ||
    isManagerLike(actor.role);

  if (!canEdit) throw new ApiError(403, "Forbidden");

  const patch: Record<string, unknown> = {};

  if (input.title !== undefined) {
    const nextTitle = input.title.trim();
    if (!nextTitle) throw new ApiError(400, "Title is required");
    patch.title = nextTitle;
  }
  if (input.description !== undefined) {
    patch.description = input.description?.trim() || null;
  }
  if (input.status !== undefined) {
    if (!TASK_STATUSES.has(input.status)) {
      throw new ApiError(400, "Invalid status");
    }
    patch.status = input.status;
  }
  if (input.durationMinutes !== undefined) {
    patch.duration_minutes = Math.max(1, Math.round(input.durationMinutes));
  }
  if (input.remindMinutesBefore !== undefined) {
    patch.remind_minutes_before = Math.max(0, Math.round(input.remindMinutesBefore));
  }
  if (input.scheduledAtLocal !== undefined || input.timezone !== undefined) {
    const timezone = input.timezone?.trim() || row.timezone;
    const local =
      input.scheduledAtLocal?.trim() ||
      new Date(row.scheduled_at).toISOString().slice(0, 16);
    patch.scheduled_at = parseScheduledAt(local, timezone);
    patch.timezone = timezone;
  }
  if (input.assigneeId !== undefined && isManagerLike(actor.role)) {
    const assignee = await loadProfile(supabase, input.assigneeId);
    if (!assignee) throw new ApiError(404, "Assignee not found");
    await assertCanAssignTo(actor, assignee, organizationId);
    patch.assignee_id = input.assigneeId;
  }

  if (Object.keys(patch).length === 0) {
    return mapTask(row);
  }

  const { data, error } = await supabase
    .from("scheduled_tasks")
    .update(patch)
    .eq("id", taskId)
    .select(TASK_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to update task");
  }

  return mapTask(data as TaskRow);
}

export async function deleteScheduledTask(
  supabase: SupabaseClient,
  actor: User,
  taskId: string,
): Promise<void> {
  const organizationId = await getActorOrganizationId(supabase, actor.id);

  const { data: existing, error: loadError } = await supabase
    .from("scheduled_tasks")
    .select("id, assignee_id, created_by_id")
    .eq("id", taskId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (loadError) throw loadError;
  if (!existing) throw new ApiError(404, "Task not found");

  const canDelete =
    existing.assignee_id === actor.id ||
    existing.created_by_id === actor.id ||
    isManagerLike(actor.role);

  if (!canDelete) throw new ApiError(403, "Forbidden");

  const { error } = await supabase.from("scheduled_tasks").delete().eq("id", taskId);
  if (error) throw new ApiError(500, error.message);
}

export async function listAssignableMembers(
  supabase: SupabaseClient,
  actor: User,
): Promise<ScheduleMemberOption[]> {
  if (!isManagerLike(actor.role)) {
    throw new ApiError(403, "Forbidden");
  }

  const organizationId = await getActorOrganizationId(supabase, actor.id);
  return listScheduleMembers(supabase, actor, organizationId);
}
