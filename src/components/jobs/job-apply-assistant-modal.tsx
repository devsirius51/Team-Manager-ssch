"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { JobApplyWorkspace } from "@/components/jobs/job-apply-workspace";
import { Button } from "@/components/ui/button";
import { JobLink } from "@/modules/job-links/types";
import type { Profile } from "@/types";

export interface JobApplyAssistantModalProps {
  open: boolean;
  onClose: () => void;
  job: JobLink;
  profileId: string;
  profiles: Profile[];
  onApplied?: () => void;
}

export function JobApplyAssistantModal({
  open,
  onClose,
  job,
  profileId,
  profiles,
  onApplied,
}: JobApplyAssistantModalProps) {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-apply-modal-title"
        className="relative z-10 flex max-h-[95vh] w-full max-w-[min(96vw,1440px)] flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-xl"
      >
        <div className="flex justify-end border-b border-border px-4 py-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <JobApplyWorkspace
            job={job}
            profileId={profileId}
            profiles={profiles}
            showBackLink={false}
            onApplied={() => {
              onApplied?.();
              onClose();
            }}
            backHref="/jobs"
          />
        </div>
      </div>
    </div>
  );
}
