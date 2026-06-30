"use client";

import { useEffect, useState } from "react";
import { updateJobApplyBlocked } from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import {
  COULD_NOT_APPLY_REASONS,
  getCouldNotApplyReasonLabel,
} from "@/modules/job-links/skip-reasons/could-not-apply-catalog";
import type { JobLink } from "@/modules/job-links/types";
import { POOL_COMPACT_SELECT } from "@/modules/job-links/job-pool-status-styles";
import { cn } from "@/lib/utils";

export interface JobApplyBlockedManagerSelectProps {
  job: JobLink;
  canEdit: boolean;
  compact?: boolean;
  pool?: boolean;
  className?: string;
  onChanged?: () => void;
}

export function JobApplyBlockedManagerSelect({
  job,
  canEdit,
  compact = false,
  pool = false,
  className,
  onChanged,
}: JobApplyBlockedManagerSelectProps) {
  const flaggedReason = job.applyBlocked?.reason ?? "";
  const [value, setValue] = useState(flaggedReason);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setValue(flaggedReason);
    setError("");
  }, [flaggedReason, job.id]);

  if (!canEdit) {
    if (!flaggedReason) {
      return <span className="text-[11px] text-content-subtle">—</span>;
    }
    return (
      <span
        className={cn(
          "block truncate text-[10px] font-medium text-amber-800 dark:text-amber-200",
          className,
        )}
        title={getCouldNotApplyReasonLabel(flaggedReason)}
      >
        {getCouldNotApplyReasonLabel(flaggedReason)}
      </span>
    );
  }

  async function persist(nextReason: string | null) {
    setSaving(true);
    setError("");
    try {
      await updateJobApplyBlocked(job.id, nextReason);
      onChanged?.();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not update team flag");
      setValue(flaggedReason);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={cn(pool ? "w-full" : "min-w-[10rem]", className)}>
      <select
        className={cn(
          pool
            ? cn(
                POOL_COMPACT_SELECT,
                flaggedReason
                  ? "border-amber-300/80 bg-amber-50 font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                  : "text-content-muted",
              )
            : cn(
                "field-select w-full",
                compact ? "py-1 text-xs" : "text-sm",
                flaggedReason && "border-amber-300 dark:border-amber-800",
              ),
        )}
        value={value}
        disabled={saving}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          void persist(next || null);
        }}
        aria-label={`Team flag for ${job.role}`}
        title="Team-wide flag for all bidders"
      >
        <option value="">{pool ? "Team: none" : "Not flagged"}</option>
        {COULD_NOT_APPLY_REASONS.map((reason) => (
          <option key={reason.id} value={reason.id}>
            {pool ? reason.label.replace(/ \/ .*/, "") : reason.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1 text-[11px] text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
