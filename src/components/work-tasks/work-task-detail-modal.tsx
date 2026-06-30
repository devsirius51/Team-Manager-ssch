"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, Play, Upload, X } from "lucide-react";
import {
  cancelPendingWorkTaskAssignments,
  cancelWorkTaskAssignment,
  updateWorkTaskAssignment,
  uploadWorkTaskAttachment,
  workTaskAttachmentDownloadUrl,
} from "@/lib/api/work-tasks";
import { ApiRequestError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { WorkTaskAssignmentRecord } from "@/types/work-tasks";

const PROOF_ACCEPT =
  ".png,.jpg,.jpeg,.gif,.webp,.pdf,.docx,.zip,.rar,image/*,application/pdf";

function formatDateTime(value: string | null) {
  if (!value) return null;
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface WorkTaskDetailModalProps {
  open: boolean;
  assignment: WorkTaskAssignmentRecord | null;
  onClose: () => void;
  onUpdated: () => void;
  canManage: boolean;
  isAssignee: boolean;
  showAssignee?: boolean;
  /** Same work_task_id siblings for bulk cancel (org view) */
  siblingPendingCount?: number;
}

export function WorkTaskDetailModal({
  open,
  assignment,
  onClose,
  onUpdated,
  canManage,
  isAssignee,
  showAssignee = false,
  siblingPendingCount = 0,
}: WorkTaskDetailModalProps) {
  const [completionNote, setCompletionNote] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [bulkCancel, setBulkCancel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !assignment) return;
    setCompletionNote(assignment.completionNote ?? "");
    setCancelReason("");
    setShowCancelForm(false);
    setBulkCancel(false);
    setError("");
  }, [open, assignment]);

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

  if (!open || !assignment) return null;

  const isClosed =
    assignment.status === "completed" || assignment.status === "cancelled";
  const canActAsAssignee = isAssignee && !isClosed;

  async function handleStart() {
    setSubmitting(true);
    setError("");
    try {
      await updateWorkTaskAssignment(assignment!.id, { status: "in_progress" });
      onUpdated();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Update failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleComplete() {
    setSubmitting(true);
    setError("");
    try {
      await updateWorkTaskAssignment(assignment!.id, {
        status: "completed",
        completionNote: completionNote || null,
      });
      onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not complete task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveNote() {
    if (assignment!.status === "completed" || assignment!.status === "cancelled") return;
    setSubmitting(true);
    setError("");
    try {
      await updateWorkTaskAssignment(assignment!.id, {
        completionNote: completionNote || null,
      });
      onUpdated();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not save note");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    try {
      for (const file of Array.from(files)) {
        await uploadWorkTaskAttachment(assignment!.id, file);
      }
      onUpdated();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleCancel() {
    const reason = cancelReason.trim();
    if (!reason) {
      setError("Cancellation reason is required");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      if (bulkCancel && siblingPendingCount > 1) {
        await cancelPendingWorkTaskAssignments(assignment!.workTaskId, { reason });
      } else {
        await cancelWorkTaskAssignment(assignment!.id, { reason });
      }
      onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Cancel failed");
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
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl border border-border bg-surface-elevated shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div className="min-w-0">
            <div className="mb-2">
              <StatusBadge status={assignment.status} />
            </div>
            <h2
              className={cn(
                "font-semibold text-content",
                isClosed && "opacity-80",
              )}
            >
              {assignment.title}
            </h2>
            {assignment.dueAt ? (
              <p className="mt-1 text-sm text-content-muted">
                Due {formatDateTime(assignment.dueAt)}
              </p>
            ) : null}
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-4">
          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          ) : null}

          {assignment.description ? (
            <p className="whitespace-pre-wrap text-sm text-content">{assignment.description}</p>
          ) : null}

          <div className="space-y-1 text-sm text-content-muted">
            {showAssignee ? (
              <p>
                Assigned to{" "}
                <span className="font-medium text-content">{assignment.assigneeName}</span>
              </p>
            ) : null}
            <p>
              Assigned by{" "}
              <span className="font-medium text-content">{assignment.assignedByName}</span>
              {" · "}
              {formatDateTime(assignment.assignedAt)}
            </p>
            {assignment.proofRequired ? (
              <p className="text-amber-700 dark:text-amber-300">Proof required on completion</p>
            ) : null}
          </div>

          {assignment.status === "cancelled" && assignment.cancellationReason ? (
            <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
              <p className="font-medium text-content">Cancelled</p>
              <p className="mt-1 text-content-muted">{assignment.cancellationReason}</p>
              {assignment.cancelledByName ? (
                <p className="mt-1 text-xs text-content-subtle">
                  by {assignment.cancelledByName}
                </p>
              ) : null}
            </div>
          ) : null}

          {assignment.status === "completed" && assignment.completionNote ? (
            <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
              <p className="font-medium text-content">Completion note</p>
              <p className="mt-1 whitespace-pre-wrap text-content-muted">
                {assignment.completionNote}
              </p>
            </div>
          ) : null}

          {assignment.attachments.length > 0 ? (
            <div>
              <p className="mb-2 text-sm font-medium text-content">Attachments</p>
              <ul className="space-y-1">
                {assignment.attachments.map((file) => (
                  <li key={file.id}>
                    <a
                      href={workTaskAttachmentDownloadUrl(file.id)}
                      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-primary hover:bg-surface-muted"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      <span className="truncate">{file.fileName}</span>
                      <span className="shrink-0 text-xs text-content-muted">
                        {formatFileSize(file.fileSizeBytes)}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {canActAsAssignee ? (
            <div className="space-y-3 border-t border-border pt-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-content">
                  Completion note
                  {assignment.proofRequired ? (
                    <span className="font-normal text-content-muted">
                      {" "}
                      (required if no files)
                    </span>
                  ) : null}
                </span>
                <textarea
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content"
                  placeholder="What did you do?"
                />
              </label>

              {assignment.status !== "completed" ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleSaveNote()}
                  >
                    Save note
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={PROOF_ACCEPT}
                    multiple
                    className="hidden"
                    onChange={(e) => void handleUpload(e.target.files)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="mr-1 h-4 w-4" />
                    {uploading ? "Uploading…" : "Upload proof"}
                  </Button>
                </div>
              ) : null}

              <p className="text-xs text-content-muted">
                Allowed: images, PDF, DOCX, ZIP, RAR (max 25 MB each)
              </p>
            </div>
          ) : null}

          {canManage && !isClosed && showCancelForm ? (
            <div className="space-y-3 border-t border-border pt-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-content">
                  Cancellation reason
                </span>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={2}
                  required
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content"
                  placeholder="Why is this task being cancelled?"
                />
              </label>
              {siblingPendingCount > 1 ? (
                <label className="flex items-center gap-2 text-sm text-content">
                  <input
                    type="checkbox"
                    checked={bulkCancel}
                    onChange={(e) => setBulkCancel(e.target.checked)}
                    className="rounded border-border"
                  />
                  Cancel all {siblingPendingCount} pending assignments for this task
                </label>
              ) : null}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCancelForm(false)}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={submitting}
                  onClick={() => void handleCancel()}
                  className="text-red-700 dark:text-red-400"
                >
                  Confirm cancel
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-6 py-4">
          {canActAsAssignee && assignment.status === "pending" ? (
            <Button type="button" size="sm" disabled={submitting} onClick={() => void handleStart()}>
              <Play className="mr-1 h-4 w-4" />
              Start
            </Button>
          ) : null}
          {canActAsAssignee && assignment.status !== "completed" ? (
            <Button type="button" size="sm" disabled={submitting} onClick={() => void handleComplete()}>
              <Check className="mr-1 h-4 w-4" />
              Mark complete
            </Button>
          ) : null}
          {canManage && !isClosed && !showCancelForm ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowCancelForm(true)}
            >
              Cancel task
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="ml-auto">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
