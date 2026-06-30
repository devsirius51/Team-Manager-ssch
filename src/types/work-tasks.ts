export type WorkTaskAssignmentStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface WorkTaskAttachmentRecord {
  id: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  createdAt: string;
  downloadUrl?: string;
}

export interface WorkTaskAssignmentRecord {
  id: string;
  workTaskId: string;
  title: string;
  description: string | null;
  proofRequired: boolean;
  dueAt: string | null;
  assigneeId: string;
  assigneeName: string;
  assigneeRole: string;
  assignedById: string;
  assignedByName: string;
  status: WorkTaskAssignmentStatus;
  completionNote: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelledById: string | null;
  cancelledByName: string | null;
  cancellationReason: string | null;
  assignedAt: string;
  updatedAt: string;
  attachments: WorkTaskAttachmentRecord[];
}

import type { BidderType, UserRole } from "@/types";

export interface WorkTaskAssignableMember {
  id: string;
  name: string;
  role: UserRole;
  teamId: string | null;
  bidderType?: BidderType | null;
}

export interface CreateWorkTaskInput {
  title: string;
  description?: string;
  proofRequired?: boolean;
  dueAt?: string | null;
  assigneeIds: string[];
}

export interface UpdateWorkTaskAssignmentInput {
  status?: "in_progress" | "completed";
  completionNote?: string | null;
}

export interface CancelWorkTaskAssignmentInput {
  reason: string;
}

export interface CancelWorkTaskPendingInput {
  reason: string;
}

export interface WorkTaskAssignmentsListResponse {
  assignments: WorkTaskAssignmentRecord[];
  assignableMembers: WorkTaskAssignableMember[];
  canAssign: boolean;
  isOrgView: boolean;
}
