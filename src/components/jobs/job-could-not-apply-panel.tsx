"use client";

import { useEffect, useMemo, useState } from "react";
import { Ban, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { updateJobProfileTag } from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import {
  COULD_NOT_APPLY_REASONS,
  getCouldNotApplyReasonLabel,
} from "@/modules/job-links/skip-reasons/could-not-apply-catalog";
import { cn } from "@/lib/utils";

export interface JobCouldNotApplyPanelProps {
  jobId: string;
  profileId: string;
  applyStatus: ProfileApplyStatus;
  failureReason?: string | null;
  compact?: boolean;
  className?: string;
  onMarked?: () => void;
}

export function JobCouldNotApplyPanel({
  jobId,
  profileId,
  applyStatus,
  failureReason = null,
  compact = false,
  className,
  onMarked,
}: JobCouldNotApplyPanelProps) {
  const [selectedReason, setSelectedReason] = useState(failureReason ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [marked, setMarked] = useState(applyStatus === "could_not_apply");

  useEffect(() => {
    setSelectedReason(failureReason ?? "");
    setMarked(applyStatus === "could_not_apply");
    setError("");
  }, [applyStatus, failureReason, jobId, profileId]);

  const reasonLabel = useMemo(() => {
    const reasonId = failureReason || (marked ? selectedReason : null);
    return reasonId ? getCouldNotApplyReasonLabel(reasonId) : null;
  }, [failureReason, marked, selectedReason]);

  async function handleMarkCouldNotApply() {
    if (!selectedReason) {
      setError("Select a reason before marking as couldn't apply");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await updateJobProfileTag(jobId, profileId, {
        applyStatus: "could_not_apply",
        failureReason: selectedReason,
      });
      setMarked(true);
      onMarked?.();
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Could not update apply status",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (applyStatus === "applied") {
    return null;
  }

  if (marked || applyStatus === "could_not_apply") {
    return (
      <div
        className={cn(
          "rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100",
          className,
        )}
      >
        <div className="flex items-start gap-2">
          <Ban className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Marked as couldn&apos;t apply</p>
            {reasonLabel ? (
              <p className="mt-1 text-amber-800/90 dark:text-amber-200/90">
                Reason: {reasonLabel}
              </p>
            ) : null}
            <p className="mt-1 text-xs text-amber-800/80 dark:text-amber-200/70">
              This job is flagged for your team. The job pool updates automatically in other
              tabs.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className={compact ? "px-4 py-3" : undefined}>
        <div className="flex items-center gap-2">
          <Ban className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h2 className="font-semibold text-content">Couldn&apos;t apply</h2>
        </div>
        <p className="text-sm text-content-muted">
          If you cannot complete this application, choose a reason and save. Your team will see
          this flag on the job link so others do not repeat the same blocker.
        </p>
      </CardHeader>
      <CardContent className={cn("space-y-3", compact ? "px-4 pb-4" : undefined)}>
        {error ? (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}

        <div>
          <label className="field-label" htmlFor="could-not-apply-reason">
            Reason
          </label>
          <select
            id="could-not-apply-reason"
            className={cn("field-select w-full", compact ? "py-1.5 text-sm" : "text-sm")}
            value={selectedReason}
            onChange={(event) => {
              setSelectedReason(event.target.value);
              setError("");
            }}
          >
            <option value="">Select reason…</option>
            {COULD_NOT_APPLY_REASONS.map((reason) => (
              <option key={reason.id} value={reason.id}>
                {reason.label}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="secondary"
          disabled={submitting || !selectedReason}
          onClick={() => void handleMarkCouldNotApply()}
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Mark as couldn't apply"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
