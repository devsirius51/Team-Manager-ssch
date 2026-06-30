"use client";

import { useEffect, useState } from "react";
import { ClipboardList, X } from "lucide-react";
import { createWorkTask } from "@/lib/api/work-tasks";
import { ApiRequestError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BidderType, UserRole } from "@/types";
import type { WorkTaskAssignableMember } from "@/types/work-tasks";

export interface WorkTaskAssignModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  members: WorkTaskAssignableMember[];
}

export function WorkTaskAssignModal({
  open,
  onClose,
  onSaved,
  members,
}: WorkTaskAssignModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [proofRequired, setProofRequired] = useState(false);
  const [dueAt, setDueAt] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setDescription("");
    setProofRequired(false);
    setDueAt("");
    setSelectedIds(new Set());
    setError("");
  }, [open]);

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

  function toggleMember(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(members.map((m) => m.id)));
  }

  function clearAll() {
    setSelectedIds(new Set());
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createWorkTask({
        title,
        description: description || undefined,
        proofRequired,
        dueAt: dueAt || null,
        assigneeIds: [...selectedIds],
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to assign task");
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
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-content">Assign work task</h2>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-4 overflow-y-auto px-6 py-4">
            {error ? (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            ) : null}

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-content">Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content"
                placeholder="What needs to be done?"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-content">
                Description <span className="font-normal text-content-muted">(optional)</span>
              </span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content"
                placeholder="Instructions or context"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-content">
                Due date <span className="font-normal text-content-muted">(optional)</span>
              </span>
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-content">
              <input
                type="checkbox"
                checked={proofRequired}
                onChange={(e) => setProofRequired(e.target.checked)}
                className="rounded border-border"
              />
              Require proof (note or file) on completion
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-content">Assignees</span>
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    className="text-primary hover:underline"
                    onClick={selectAll}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="text-content-muted hover:underline"
                    onClick={clearAll}
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
                {members.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-content-muted">No assignable members</p>
                ) : (
                  members.map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-muted"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(member.id)}
                        onChange={() => toggleMember(member.id)}
                        className="rounded border-border"
                      />
                      <span className="min-w-0 flex-1 text-sm text-content">{member.name}</span>
                      {member.role === UserRole.BIDDER ? (
                        <Badge
                          tone={member.bidderType === BidderType.EXTERNAL ? "purple" : "blue"}
                          className="shrink-0"
                        >
                          {member.bidderType === BidderType.EXTERNAL ? "External" : "Internal"}
                        </Badge>
                      ) : (
                        <span className="shrink-0 text-xs capitalize text-content-muted">
                          {member.role.replace(/_/g, " ")}
                        </span>
                      )}
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || selectedIds.size === 0}>
              {submitting ? "Assigning…" : `Assign to ${selectedIds.size || 0}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
