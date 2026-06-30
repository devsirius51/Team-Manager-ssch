import { api } from "@/lib/api/client";
import type {
  CancelWorkTaskAssignmentInput,
  CancelWorkTaskPendingInput,
  CreateWorkTaskInput,
  UpdateWorkTaskAssignmentInput,
  WorkTaskAssignmentRecord,
  WorkTaskAssignmentsListResponse,
  WorkTaskAssignmentStatus,
} from "@/types/work-tasks";

export function fetchWorkTaskAssignments(options?: {
  status?: WorkTaskAssignmentStatus | "all";
  assigneeId?: string;
}) {
  const params = new URLSearchParams();
  if (options?.status && options.status !== "all") {
    params.set("status", options.status);
  }
  if (options?.assigneeId) {
    params.set("assigneeId", options.assigneeId);
  }
  const qs = params.toString();
  return api<WorkTaskAssignmentsListResponse>(
    `/work-tasks/assignments${qs ? `?${qs}` : ""}`,
  );
}

export function createWorkTask(input: CreateWorkTaskInput) {
  return api<{ assignments: WorkTaskAssignmentRecord[] }>("/work-tasks", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateWorkTaskAssignment(
  assignmentId: string,
  input: UpdateWorkTaskAssignmentInput,
) {
  return api<{ assignment: WorkTaskAssignmentRecord }>(
    `/work-tasks/assignments/${assignmentId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
}

export function cancelWorkTaskAssignment(
  assignmentId: string,
  input: CancelWorkTaskAssignmentInput,
) {
  return api<{ assignment: WorkTaskAssignmentRecord }>(
    `/work-tasks/assignments/${assignmentId}/cancel`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export function cancelPendingWorkTaskAssignments(
  workTaskId: string,
  input: CancelWorkTaskPendingInput,
) {
  return api<{ cancelled: number }>(`/work-tasks/${workTaskId}/cancel-pending`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function uploadWorkTaskAttachment(
  assignmentId: string,
  file: File,
) {
  const form = new FormData();
  form.append("file", file, file.name);

  const res = await fetch(`/api/v1/work-tasks/assignments/${assignmentId}/attachments`, {
    method: "POST",
    body: form,
    credentials: "include",
  });

  const body = (await res.json().catch(() => ({}))) as {
    data?: { attachment: WorkTaskAssignmentRecord["attachments"][number] };
    error?: string;
  };

  if (!res.ok) {
    throw new Error(body.error ?? "Upload failed");
  }

  return body.data!.attachment;
}

export function workTaskAttachmentDownloadUrl(attachmentId: string) {
  return `/api/v1/work-tasks/attachments/${attachmentId}/download`;
}
