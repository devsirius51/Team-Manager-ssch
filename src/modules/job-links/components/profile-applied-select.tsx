"use client";

import { useJobLinks } from "@/modules/job-links/job-links-context";
import { getPolicySkipReason, isProfileApplied } from "@/modules/job-links/utils";
import { JobLink } from "@/modules/job-links/types";
import { cn } from "@/lib/utils";

interface ProfileAppliedSelectProps {
  job: JobLink;
  profileId: string;
  canEdit?: boolean;
  compact?: boolean;
  className?: string;
  onAppliedChange?: (jobId: string, profileId: string, applied: boolean) => void;
}

export function ProfileAppliedSelect({
  job,
  profileId,
  canEdit = true,
  compact = false,
  className,
  onAppliedChange,
}: ProfileAppliedSelectProps) {
  const { setProfileApplied } = useJobLinks();
  const applied = isProfileApplied(job, profileId);
  const policySkip = getPolicySkipReason(job);
  const locked = Boolean(policySkip);

  if (!canEdit || locked) {
    return (
      <span
        className={cn(
          "text-xs font-medium",
          applied ? "text-emerald-600 dark:text-emerald-400" : "text-content-muted",
          className,
        )}
      >
        {applied ? "Applied" : "Not applied"}
      </span>
    );
  }

  return (
    <select
      value={applied ? "applied" : "not_applied"}
      onChange={(e) => {
        const applied = e.target.value === "applied";
        if (onAppliedChange) {
          onAppliedChange(job.id, profileId, applied);
          return;
        }
        setProfileApplied(job.id, profileId, applied);
      }}
      className={cn(
        "field-select w-full min-w-[120px]",
        compact ? "py-1.5 text-xs" : "text-sm",
        className,
      )}
    >
      <option value="not_applied">Not applied</option>
      <option value="applied">Applied</option>
    </select>
  );
}
