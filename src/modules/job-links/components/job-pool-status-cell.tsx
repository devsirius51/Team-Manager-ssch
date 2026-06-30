"use client";

import { Flag } from "lucide-react";
import { SkipReasonSelect } from "@/modules/job-links/components/skip-reason-select";
import { ProfileApplicationStatusSelect } from "@/modules/job-links/components/profile-application-status-select";
import { JobApplyBlockedManagerSelect } from "@/modules/job-links/components/job-apply-blocked-manager-select";
import { getCouldNotApplyReasonLabel } from "@/modules/job-links/skip-reasons/could-not-apply-catalog";
import { POOL_STATUS_COLUMN_CLASS } from "@/modules/job-links/job-pool-status-styles";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import {
  getEffectiveProfileSkipReason,
  getProfileApplyStatus,
  isProfileMarkedEligible,
} from "@/modules/job-links/utils";
import type { JobLink } from "@/modules/job-links/types";
import { cn } from "@/lib/utils";

export interface JobPoolStatusCellProps {
  job: JobLink;
  profileId: string | null;
  canApply: boolean;
  canManage: boolean;
  canEditSkip: boolean;
  className?: string;
  onProfileStatusChange?: (
    jobId: string,
    profileId: string,
    status: ProfileApplyStatus,
    failureReason?: string | null,
  ) => void;
  onProfileSkipReasonChange?: (
    jobId: string,
    profileId: string,
    reason: string | null,
  ) => void;
  onJobApplyBlockedChange?: () => void;
}

export function JobPoolStatusCell({
  job,
  profileId,
  canApply,
  canManage,
  canEditSkip,
  className,
  onProfileStatusChange,
  onProfileSkipReasonChange,
  onJobApplyBlockedChange,
}: JobPoolStatusCellProps) {
  const applyStatus = profileId ? getProfileApplyStatus(job, profileId) : null;
  const markedEligible = profileId ? isProfileMarkedEligible(job, profileId) : false;
  const showTeamWarning =
    Boolean(job.applyBlocked) &&
    (!profileId || applyStatus === "not_explored");

  return (
    <div className={cn(POOL_STATUS_COLUMN_CLASS, "space-y-1", className)}>
      {showTeamWarning && job.applyBlocked ? (
        <div
          className="flex items-center gap-1 rounded-md bg-amber-100/90 px-1.5 py-0.5 dark:bg-amber-950/50"
          title={
            job.applyBlocked.flaggedByName
              ? `Flagged by ${job.applyBlocked.flaggedByName}`
              : undefined
          }
        >
          <Flag className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
          <span className="truncate text-[10px] font-medium leading-tight text-amber-900 dark:text-amber-100">
            {getCouldNotApplyReasonLabel(job.applyBlocked.reason)}
          </span>
        </div>
      ) : null}

      {canManage ? (
        <JobApplyBlockedManagerSelect
          job={job}
          canEdit
          compact
          pool
          onChanged={onJobApplyBlockedChange}
        />
      ) : null}

      {profileId ? (
        <div className="space-y-1">
          <ProfileApplicationStatusSelect
            job={job}
            profileId={profileId}
            canEdit={canApply}
            variant="pool"
            onStatusChange={onProfileStatusChange}
          />
          {canApply && applyStatus === "not_explored" ? (
            <SkipReasonSelect
              jobId={job.id}
              job={job}
              profileId={profileId}
              value={getEffectiveProfileSkipReason(job, profileId)}
              workMode={job.workMode}
              canEdit={canEditSkip}
              compact
              pool
              className="min-w-0 w-full"
              onSkipReasonChange={
                onProfileSkipReasonChange
                  ? (_jobId, id, reason) => {
                      if (id) onProfileSkipReasonChange(job.id, id, reason);
                    }
                  : undefined
              }
            />
          ) : null}
          {canApply && applyStatus === "not_explored" && markedEligible ? (
            <span className="block text-center text-[9px] font-medium uppercase tracking-wide text-violet-600 dark:text-violet-400">
              Eligible
            </span>
          ) : null}
        </div>
      ) : canManage && !job.applyBlocked ? (
        <span className="block py-1 text-center text-[11px] text-content-subtle">—</span>
      ) : null}
    </div>
  );
}
