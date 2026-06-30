"use client";

import { useEffect, useMemo, useState } from "react";
import { useJobLinks } from "@/modules/job-links/job-links-context";
import {
  PROFILE_APPLY_STATUS_LABELS,
  type ProfileApplyStatus,
} from "@/modules/job-links/apply-status";
import {
  getCouldNotApplyReasonLabel,
  COULD_NOT_APPLY_REASONS,
} from "@/modules/job-links/skip-reasons/could-not-apply-catalog";
import { getPolicySkipReason, getProfileApplyStatus } from "@/modules/job-links/utils";
import {
  POOL_COMPACT_SELECT,
  PROFILE_STATUS_PILL,
} from "@/modules/job-links/job-pool-status-styles";
import { JobLink } from "@/modules/job-links/types";
import { cn } from "@/lib/utils";

interface ProfileApplicationStatusSelectProps {
  job: JobLink;
  profileId: string;
  canEdit?: boolean;
  compact?: boolean;
  variant?: "default" | "pool";
  className?: string;
  onStatusChange?: (
    jobId: string,
    profileId: string,
    status: ProfileApplyStatus,
    failureReason?: string | null,
  ) => void;
}

export function ProfileApplicationStatusSelect({
  job,
  profileId,
  canEdit = true,
  compact = false,
  variant = "default",
  className,
  onStatusChange,
}: ProfileApplicationStatusSelectProps) {
  const { setProfileApplyStatus, skipReasons } = useJobLinks();
  const status = getProfileApplyStatus(job, profileId);
  const policySkip = getPolicySkipReason(job);
  const locked = Boolean(policySkip);
  const tag = job.profileTags?.find((t) => t.profileId === profileId);
  const failureReason = tag?.skipReason ?? null;

  const [pendingReason, setPendingReason] = useState(failureReason ?? "");
  const [awaitingReason, setAwaitingReason] = useState(false);

  useEffect(() => {
    setPendingReason(failureReason ?? "");
    setAwaitingReason(false);
  }, [failureReason, job.id, profileId]);

  const reasonOptions = useMemo(() => {
    const custom = skipReasons.filter(
      (r) =>
        !r.isSystem &&
        !COULD_NOT_APPLY_REASONS.some((builtIn) => builtIn.id === r.id),
    );
    return [...COULD_NOT_APPLY_REASONS, ...custom];
  }, [skipReasons]);

  const isPool = variant === "pool";

  if (!canEdit || locked) {
    const pill = PROFILE_STATUS_PILL[status];
    if (isPool) {
      return (
        <div className={cn("space-y-0.5", className)}>
          <span
            className={cn(
              "inline-flex w-full items-center justify-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              pill.className,
            )}
          >
            {status === "could_not_apply" ? pill.label : PROFILE_APPLY_STATUS_LABELS[status]}
          </span>
          {status === "could_not_apply" && failureReason ? (
            <p
              className="truncate text-center text-[9px] leading-tight text-content-muted"
              title={getCouldNotApplyReasonLabel(failureReason, skipReasons)}
            >
              {getCouldNotApplyReasonLabel(failureReason, skipReasons)}
            </p>
          ) : null}
        </div>
      );
    }

    return (
      <div className={cn("space-y-1", className)}>
        <span
          className={cn(
            "text-xs font-medium",
            status === "applied"
              ? "text-emerald-600 dark:text-emerald-400"
              : status === "could_not_apply"
                ? "text-amber-600 dark:text-amber-400"
                : "text-content-muted",
          )}
        >
          {PROFILE_APPLY_STATUS_LABELS[status]}
        </span>
        {status === "could_not_apply" && failureReason && (
          <p className="text-[11px] text-content-muted">
            {getCouldNotApplyReasonLabel(failureReason, skipReasons)}
          </p>
        )}
      </div>
    );
  }

  function persist(
    nextStatus: ProfileApplyStatus,
    reason: string | null = null,
  ) {
    if (onStatusChange) {
      onStatusChange(job.id, profileId, nextStatus, reason);
      return;
    }
    setProfileApplyStatus(job.id, profileId, nextStatus, reason);
  }

  function handleStatusChange(nextStatus: ProfileApplyStatus) {
    if (nextStatus === "could_not_apply") {
      if (pendingReason) {
        persist(nextStatus, pendingReason);
        setAwaitingReason(false);
      } else {
        setAwaitingReason(true);
      }
      return;
    }
    setAwaitingReason(false);
    persist(nextStatus, null);
  }

  function handleReasonChange(reasonId: string) {
    setPendingReason(reasonId);
    if (reasonId) {
      persist("could_not_apply", reasonId);
      setAwaitingReason(false);
    }
  }

  const displayStatus: ProfileApplyStatus =
    awaitingReason || status === "could_not_apply"
      ? "could_not_apply"
      : status;

  const showReasonSelect = displayStatus === "could_not_apply";

  const pill = PROFILE_STATUS_PILL[displayStatus];

  return (
    <div className={cn(isPool ? "space-y-1" : "space-y-1.5", className)}>
      <select
        value={displayStatus}
        onChange={(e) => handleStatusChange(e.target.value as ProfileApplyStatus)}
        className={cn(
          isPool
            ? cn(POOL_COMPACT_SELECT, "font-semibold", pill.selectClassName)
            : cn(
                "field-select w-full min-w-[140px]",
                compact ? "py-1.5 text-xs" : "text-sm",
              ),
        )}
      >
        <option value="not_explored">
          {isPool ? "New" : PROFILE_APPLY_STATUS_LABELS.not_explored}
        </option>
        <option value="applied">{PROFILE_APPLY_STATUS_LABELS.applied}</option>
        <option value="could_not_apply">
          {isPool ? "Blocked" : PROFILE_APPLY_STATUS_LABELS.could_not_apply}
        </option>
      </select>

      {showReasonSelect && (
        <select
          value={pendingReason}
          onChange={(e) => handleReasonChange(e.target.value)}
          className={cn(
            isPool
              ? cn(POOL_COMPACT_SELECT, "text-content-secondary")
              : cn(
                  "field-select w-full min-w-[140px]",
                  compact ? "py-1.5 text-xs" : "text-sm",
                  !pendingReason && "text-content-muted",
                ),
          )}
        >
          <option value="">Reason…</option>
          {reasonOptions.map((reason) => (
            <option key={reason.id} value={reason.id}>
              {reason.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
