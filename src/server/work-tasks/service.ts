import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdminLike, isManagerLike } from "@/lib/auth/scope";
import {
  mapProfileToUser,
  PROFILE_MEMBER_SELECT,
  type ProfileRow,
} from "@/server/auth/profile";
import { ApiError } from "@/server/http/errors";
import { User, UserRole, UserStatus } from "@/types";
import type {
  CancelWorkTaskAssignmentInput,
  CancelWorkTaskPendingInput,
  CreateWorkTaskInput,
  UpdateWorkTaskAssignmentInput,
  WorkTaskAssignableMember,
  WorkTaskAssignmentRecord,
  WorkTaskAssignmentStatus,
  WorkTaskAssignmentsListResponse,
  WorkTaskAttachmentRecord,
} from "@/types/work-tasks";

const ADMIN_ASSIGNABLE_ROLES = new Set<UserRole>([
  UserRole.MANAGER,
  UserRole.BIDDER,
  UserRole.CALLER,
  UserRole.PROFILE_PROVIDER,
]);

const MANAGER_ASSIGNABLE_ROLES = new Set<UserRole>([UserRole.BIDDER]);

const ALLOWED_PROOF_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/x-zip-compressed",
  "application/vnd.rar",
  "application/x-rar-compressed",
  "application/octet-stream",
]);

const ALLOWED_PROOF_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "pdf",
  "docx",
  "zip",
  "rar",
]);

const MAX_PROOF_FILE_BYTES = 25 * 1024 * 1024;

type MemberProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  team_id: string | null;
  organization_id: string;
  status: string;
};

type AssignmentRow = {
  id: string;
  organization_id: string;
  work_task_id: string;
  assignee_id: string;
  assigned_by_id: string;
  status: string;
  completion_note: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancelled_by_id: string | null;
  cancellation_reason: string | null;
  assigned_at: string;
  updated_at: string;
  work_task: {
    title: string;
    description: string | null;
    proof_required: boolean;
    due_at: string | null;
    created_by_id: string;
  } | {
    title: string;
    description: string | null;
    proof_required: boolean;
    due_at: string | null;
    created_by_id: string;
  }[] | null;
  assignee:
    | { first_name: string; last_name: string; role: string }
    | { first_name: string; last_name: string; role: string }[]
    | null;
  assigner:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
  canceller:
    | { first_name: string; last_name: string }
    | { first_name: string; last_name: string }[]
    | null;
};

const ASSIGNMENT_SELECT = `
  id,
  organization_id,
  work_task_id,
  assignee_id,
  assigned_by_id,
  status,
  completion_note,
  completed_at,
  cancelled_at,
  cancelled_by_id,
  cancellation_reason,
  assigned_at,
  updated_at,
  work_task:work_tasks!work_task_assignments_work_task_id_fkey (
    title,
    description,
    proof_required,
    due_at,
    created_by_id
  ),
  assignee:profiles!work_task_assignments_assignee_id_fkey ( first_name, last_name, role ),
  assigner:profiles!work_task_assignments_assigned_by_id_fkey ( first_name, last_name ),
  canceller:profiles!work_task_assignments_cancelled_by_id_fkey ( first_name, last_name )
`;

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

async function loadProfile(
  supabase: SupabaseClient,
  profileId: string,
): Promise<MemberProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, role, team_id, organization_id, status")
    .eq("id", profileId)
    .maybeSingle();

  if (error) throw error;
  return data as MemberProfileRow | null;
}

function assertCanAssign(actor: User) {
  if (!isManagerLike(actor.role)) {
    throw new ApiError(403, "Only managers and admins can assign tasks");
  }
}

function assertCanAssignTo(actor: User, assignee: MemberProfileRow, organizationId: string) {
  if (assignee.organization_id !== organizationId) {
    throw new ApiError(400, "Member not found in your organization");
  }
  if (assignee.status !== UserStatus.ACTIVE) {
    throw new ApiError(400, "Member is not active");
  }

  if (isAdminLike(actor.role)) {
    if (!ADMIN_ASSIGNABLE_ROLES.has(assignee.role as UserRole)) {
      throw new ApiError(400, "This member role cannot be assigned operational tasks");
    }
    return;
  }

  if (actor.role === UserRole.MANAGER) {
    if (!MANAGER_ASSIGNABLE_ROLES.has(assignee.role as UserRole)) {
      throw new ApiError(403, "Managers can only assign tasks to bidders");
    }
    if (!actor.teamId || assignee.team_id !== actor.teamId) {
      throw new ApiError(403, "You can only assign tasks to bidders on your team");
    }
    return;
  }

  throw new ApiError(403, "Forbidden");
}

async function listAssignableMembers(
  supabase: SupabaseClient,
  actor: User,
  organizationId: string,
): Promise<WorkTaskAssignableMember[]> {
  if (!isManagerLike(actor.role)) return [];

  let query = supabase
    .from("profiles")
    .select(PROFILE_MEMBER_SELECT)
    .eq("organization_id", organizationId)
    .eq("status", UserStatus.ACTIVE)
    .order("first_name");

  if (isAdminLike(actor.role)) {
    query = query.in("role", [...ADMIN_ASSIGNABLE_ROLES]);
  } else {
    query = query
      .eq("role", UserRole.BIDDER)
      .eq("team_id", actor.teamId ?? "");
  }

  const { data, error } = await query;
  if (error) throw new ApiError(500, error.message);

  return (data ?? []).map((row) => {
    const profile = mapProfileToUser(row as ProfileRow);
    return {
      id: profile.id,
      name: fullName(profile.firstName, profile.lastName),
      role: profile.role,
      teamId: profile.teamId ?? null,
      bidderType: profile.bidderType ?? null,
    };
  });
}

async function loadAttachmentsForAssignments(
  supabase: SupabaseClient,
  assignmentIds: string[],
): Promise<Map<string, WorkTaskAttachmentRecord[]>> {
  const map = new Map<string, WorkTaskAttachmentRecord[]>();
  if (assignmentIds.length === 0) return map;

  const { data, error } = await supabase
    .from("work_task_attachments")
    .select("id, assignment_id, file_name, mime_type, file_size_bytes, storage_path, created_at")
    .in("assignment_id", assignmentIds)
    .order("created_at", { ascending: true });

  if (error) throw new ApiError(500, error.message);

  for (const row of data ?? []) {
    const list = map.get(row.assignment_id) ?? [];
    list.push({
      id: row.id,
      fileName: row.file_name,
      mimeType: row.mime_type,
      fileSizeBytes: Number(row.file_size_bytes ?? 0),
      createdAt: row.created_at,
    });
    map.set(row.assignment_id, list);
  }

  return map;
}

function mapAssignment(
  row: AssignmentRow,
  attachments: WorkTaskAttachmentRecord[],
): WorkTaskAssignmentRecord {
  const task = unwrapRelation(row.work_task);
  const assignee = unwrapRelation(row.assignee);
  const assigner = unwrapRelation(row.assigner);
  const canceller = unwrapRelation(row.canceller);

  return {
    id: row.id,
    workTaskId: row.work_task_id,
    title: task?.title ?? "Task",
    description: task?.description ?? null,
    proofRequired: Boolean(task?.proof_required),
    dueAt: task?.due_at ?? null,
    assigneeId: row.assignee_id,
    assigneeName: assignee ? fullName(assignee.first_name, assignee.last_name) : "Member",
    assigneeRole: assignee?.role ?? "",
    assignedById: row.assigned_by_id,
    assignedByName: assigner ? fullName(assigner.first_name, assigner.last_name) : "Member",
    status: row.status as WorkTaskAssignmentStatus,
    completionNote: row.completion_note,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    cancelledById: row.cancelled_by_id,
    cancelledByName: canceller ? fullName(canceller.first_name, canceller.last_name) : null,
    cancellationReason: row.cancellation_reason,
    assignedAt: row.assigned_at,
    updatedAt: row.updated_at,
    attachments,
  };
}

async function createAssignmentNotification(
  supabase: SupabaseClient,
  organizationId: string,
  assigneeId: string,
  actorName: string,
  title: string,
  assignmentId: string,
) {
  await supabase.from("notifications").insert({
    organization_id: organizationId,
    user_id: assigneeId,
    type: "work_task_assigned",
    title: "New task assigned",
    body: `${actorName} assigned you: ${title}`,
    entity_type: "work_task_assignment",
    entity_id: assignmentId,
  });
}

async function createCancellationNotification(
  supabase: SupabaseClient,
  organizationId: string,
  assigneeId: string,
  actorName: string,
  title: string,
  reason: string,
  assignmentId: string,
) {
  await supabase.from("notifications").insert({
    organization_id: organizationId,
    user_id: assigneeId,
    type: "work_task_cancelled",
    title: "Task cancelled",
    body: `${actorName} cancelled "${title}": ${reason}`,
    entity_type: "work_task_assignment",
    entity_id: assignmentId,
  });
}

export async function listWorkTaskAssignments(
  supabase: SupabaseClient,
  actor: User,
  options?: { status?: WorkTaskAssignmentStatus | "all"; assigneeId?: string | null },
): Promise<WorkTaskAssignmentsListResponse> {
  const organizationId = await getActorOrganizationId(supabase, actor.id);
  const canAssign = isManagerLike(actor.role);
  const isOrgView = canAssign;

  let query = supabase
    .from("work_task_assignments")
    .select(ASSIGNMENT_SELECT)
    .eq("organization_id", organizationId)
    .order("assigned_at", { ascending: false });

  if (canAssign) {
    const assigneeFilter = options?.assigneeId?.trim();
    if (assigneeFilter) {
      query = query.eq("assignee_id", assigneeFilter);
    }
  } else {
    query = query.eq("assignee_id", actor.id);
  }

  if (options?.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  const { data, error } = await query;
  if (error) throw new ApiError(500, error.message);

  const rows = (data ?? []) as AssignmentRow[];
  const attachmentMap = await loadAttachmentsForAssignments(
    supabase,
    rows.map((row) => row.id),
  );

  const assignableMembers = await listAssignableMembers(supabase, actor, organizationId);

  return {
    assignments: rows.map((row) =>
      mapAssignment(row, attachmentMap.get(row.id) ?? []),
    ),
    assignableMembers,
    canAssign,
    isOrgView,
  };
}

export async function createWorkTask(
  supabase: SupabaseClient,
  actor: User,
  input: CreateWorkTaskInput,
): Promise<WorkTaskAssignmentRecord[]> {
  assertCanAssign(actor);

  const title = input.title?.trim();
  if (!title) throw new ApiError(400, "Title is required");

  const assigneeIds = [...new Set((input.assigneeIds ?? []).map((id) => id.trim()).filter(Boolean))];
  if (assigneeIds.length === 0) {
    throw new ApiError(400, "Select at least one assignee");
  }

  const organizationId = await getActorOrganizationId(supabase, actor.id);

  for (const assigneeId of assigneeIds) {
    const assignee = await loadProfile(supabase, assigneeId);
    if (!assignee) throw new ApiError(404, `Assignee not found: ${assigneeId}`);
    assertCanAssignTo(actor, assignee, organizationId);
  }

  const { data: task, error: taskError } = await supabase
    .from("work_tasks")
    .insert({
      organization_id: organizationId,
      created_by_id: actor.id,
      title,
      description: input.description?.trim() || null,
      proof_required: Boolean(input.proofRequired),
      due_at: input.dueAt?.trim() || null,
    })
    .select("id")
    .single();

  if (taskError || !task) {
    throw new ApiError(500, taskError?.message ?? "Failed to create task");
  }

  const assignmentRows = assigneeIds.map((assigneeId) => ({
    organization_id: organizationId,
    work_task_id: task.id,
    assignee_id: assigneeId,
    assigned_by_id: actor.id,
    status: "pending" as const,
  }));

  const { data: inserted, error: assignError } = await supabase
    .from("work_task_assignments")
    .insert(assignmentRows)
    .select(ASSIGNMENT_SELECT);

  if (assignError || !inserted) {
    throw new ApiError(500, assignError?.message ?? "Failed to create assignments");
  }

  const actorProfile = await loadProfile(supabase, actor.id);
  const actorName = actorProfile
    ? fullName(actorProfile.first_name, actorProfile.last_name)
    : "Someone";

  const results = inserted as AssignmentRow[];
  await Promise.all(
    results.map((row) =>
      createAssignmentNotification(
        supabase,
        organizationId,
        row.assignee_id,
        actorName,
        title,
        row.id,
      ),
    ),
  );

  return results.map((row) => mapAssignment(row, []));
}

async function loadAssignment(
  supabase: SupabaseClient,
  assignmentId: string,
  organizationId: string,
): Promise<AssignmentRow> {
  const { data, error } = await supabase
    .from("work_task_assignments")
    .select(ASSIGNMENT_SELECT)
    .eq("id", assignmentId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  if (!data) throw new ApiError(404, "Assignment not found");
  return data as AssignmentRow;
}

export async function updateWorkTaskAssignment(
  supabase: SupabaseClient,
  actor: User,
  assignmentId: string,
  input: UpdateWorkTaskAssignmentInput,
): Promise<WorkTaskAssignmentRecord> {
  const organizationId = await getActorOrganizationId(supabase, actor.id);
  const existing = await loadAssignment(supabase, assignmentId, organizationId);

  if (existing.assignee_id !== actor.id) {
    throw new ApiError(403, "Only the assignee can update this task");
  }

  if (existing.status === "cancelled" || existing.status === "completed") {
    throw new ApiError(400, "This task can no longer be updated");
  }

  const updates: Record<string, unknown> = {};

  if (input.status === "in_progress") {
    updates.status = "in_progress";
  }

  if (input.status === "completed") {
    const task = unwrapRelation(existing.work_task);
    const note = input.completionNote?.trim() || null;
    const { data: attachments } = await supabase
      .from("work_task_attachments")
      .select("id")
      .eq("assignment_id", assignmentId)
      .limit(1);

    if (task?.proof_required && !note && (attachments?.length ?? 0) === 0) {
      throw new ApiError(400, "Proof is required: add a note or upload at least one file");
    }

    updates.status = "completed";
    updates.completion_note = note;
    updates.completed_at = new Date().toISOString();
  } else if (input.completionNote !== undefined) {
    updates.completion_note = input.completionNote?.trim() || null;
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No changes to apply");
  }

  const { data, error } = await supabase
    .from("work_task_assignments")
    .update(updates)
    .eq("id", assignmentId)
    .select(ASSIGNMENT_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to update assignment");
  }

  const attachmentMap = await loadAttachmentsForAssignments(supabase, [assignmentId]);
  return mapAssignment(data as AssignmentRow, attachmentMap.get(assignmentId) ?? []);
}

export async function cancelWorkTaskAssignment(
  supabase: SupabaseClient,
  actor: User,
  assignmentId: string,
  input: CancelWorkTaskAssignmentInput,
): Promise<WorkTaskAssignmentRecord> {
  if (!isManagerLike(actor.role)) {
    throw new ApiError(403, "Only assigners can cancel tasks");
  }

  const reason = input.reason?.trim();
  if (!reason) throw new ApiError(400, "Cancellation reason is required");

  const organizationId = await getActorOrganizationId(supabase, actor.id);
  const existing = await loadAssignment(supabase, assignmentId, organizationId);

  if (existing.status === "completed") {
    throw new ApiError(400, "Completed tasks cannot be cancelled");
  }
  if (existing.status === "cancelled") {
    throw new ApiError(400, "Task is already cancelled");
  }

  const { data, error } = await supabase
    .from("work_task_assignments")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      cancelled_by_id: actor.id,
      cancellation_reason: reason,
    })
    .eq("id", assignmentId)
    .select(ASSIGNMENT_SELECT)
    .single();

  if (error || !data) {
    throw new ApiError(500, error?.message ?? "Failed to cancel assignment");
  }

  const row = data as AssignmentRow;
  const task = unwrapRelation(row.work_task);
  const actorProfile = await loadProfile(supabase, actor.id);
  const actorName = actorProfile
    ? fullName(actorProfile.first_name, actorProfile.last_name)
    : "Someone";

  if (row.assignee_id !== actor.id) {
    await createCancellationNotification(
      supabase,
      organizationId,
      row.assignee_id,
      actorName,
      task?.title ?? "Task",
      reason,
      row.id,
    );
  }

  const attachmentMap = await loadAttachmentsForAssignments(supabase, [assignmentId]);
  return mapAssignment(row, attachmentMap.get(assignmentId) ?? []);
}

export async function cancelPendingWorkTaskAssignments(
  supabase: SupabaseClient,
  actor: User,
  workTaskId: string,
  input: CancelWorkTaskPendingInput,
): Promise<number> {
  if (!isManagerLike(actor.role)) {
    throw new ApiError(403, "Only assigners can cancel tasks");
  }

  const reason = input.reason?.trim();
  if (!reason) throw new ApiError(400, "Cancellation reason is required");

  const organizationId = await getActorOrganizationId(supabase, actor.id);

  const { data: pending, error: loadError } = await supabase
    .from("work_task_assignments")
    .select(ASSIGNMENT_SELECT)
    .eq("organization_id", organizationId)
    .eq("work_task_id", workTaskId)
    .in("status", ["pending", "in_progress"]);

  if (loadError) throw new ApiError(500, loadError.message);

  const rows = (pending ?? []) as AssignmentRow[];
  if (rows.length === 0) return 0;

  const { error: updateError } = await supabase
    .from("work_task_assignments")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      cancelled_by_id: actor.id,
      cancellation_reason: reason,
    })
    .eq("work_task_id", workTaskId)
    .eq("organization_id", organizationId)
    .in("status", ["pending", "in_progress"]);

  if (updateError) throw new ApiError(500, updateError.message);

  const actorProfile = await loadProfile(supabase, actor.id);
  const actorName = actorProfile
    ? fullName(actorProfile.first_name, actorProfile.last_name)
    : "Someone";

  await Promise.all(
    rows.map((row) => {
      const task = unwrapRelation(row.work_task);
      if (row.assignee_id === actor.id) return Promise.resolve();
      return createCancellationNotification(
        supabase,
        organizationId,
        row.assignee_id,
        actorName,
        task?.title ?? "Task",
        reason,
        row.id,
      );
    }),
  );

  return rows.length;
}

function validateProofFile(fileName: string, mimeType: string, size: number) {
  if (size > MAX_PROOF_FILE_BYTES) {
    throw new ApiError(400, "File exceeds 25 MB limit");
  }

  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_PROOF_MIME_TYPES.has(mimeType) && !ALLOWED_PROOF_EXTENSIONS.has(extension)) {
    throw new ApiError(400, "Unsupported file type");
  }

  if (mimeType === "application/octet-stream" && !ALLOWED_PROOF_EXTENSIONS.has(extension)) {
    throw new ApiError(400, "Unsupported file type");
  }
}

export async function uploadWorkTaskAttachment(
  supabase: SupabaseClient,
  actor: User,
  assignmentId: string,
  input: { file: Blob; fileName: string; mimeType: string },
): Promise<WorkTaskAttachmentRecord> {
  const organizationId = await getActorOrganizationId(supabase, actor.id);
  const existing = await loadAssignment(supabase, assignmentId, organizationId);

  if (existing.assignee_id !== actor.id) {
    throw new ApiError(403, "Only the assignee can upload proof files");
  }

  if (existing.status === "cancelled" || existing.status === "completed") {
    throw new ApiError(400, "Cannot upload files for a closed task");
  }

  const fileName = input.fileName?.trim() || "attachment";
  validateProofFile(fileName, input.mimeType, input.file.size);

  const safeName = fileName.replace(/[^\w.\-()+ ]/g, "_").slice(0, 180);
  const storagePath = `${organizationId}/${assignmentId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("work-task-proofs")
    .upload(storagePath, input.file, {
      contentType: input.mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new ApiError(500, uploadError.message);
  }

  const { data, error } = await supabase
    .from("work_task_attachments")
    .insert({
      organization_id: organizationId,
      assignment_id: assignmentId,
      storage_path: storagePath,
      file_name: safeName,
      mime_type: input.mimeType,
      file_size_bytes: input.file.size,
      uploaded_by_id: actor.id,
    })
    .select("id, file_name, mime_type, file_size_bytes, created_at")
    .single();

  if (error || !data) {
    await supabase.storage.from("work-task-proofs").remove([storagePath]);
    throw new ApiError(500, error?.message ?? "Failed to save attachment record");
  }

  return {
    id: data.id,
    fileName: data.file_name,
    mimeType: data.mime_type,
    fileSizeBytes: Number(data.file_size_bytes ?? 0),
    createdAt: data.created_at,
  };
}

export async function getWorkTaskAttachmentDownloadUrl(
  supabase: SupabaseClient,
  actor: User,
  attachmentId: string,
): Promise<{ url: string; fileName: string }> {
  const organizationId = await getActorOrganizationId(supabase, actor.id);

  const { data: attachment, error } = await supabase
    .from("work_task_attachments")
    .select("id, assignment_id, storage_path, file_name")
    .eq("id", attachmentId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw new ApiError(500, error.message);
  if (!attachment) throw new ApiError(404, "Attachment not found");

  await loadAssignment(supabase, attachment.assignment_id, organizationId);

  const { data: signed, error: signError } = await supabase.storage
    .from("work-task-proofs")
    .createSignedUrl(attachment.storage_path, 3600);

  if (signError || !signed?.signedUrl) {
    throw new ApiError(500, signError?.message ?? "Could not create download link");
  }

  return { url: signed.signedUrl, fileName: attachment.file_name };
}
