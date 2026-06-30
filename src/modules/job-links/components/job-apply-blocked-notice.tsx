"use client";

import { Ban } from "lucide-react";
import { getCouldNotApplyReasonLabel } from "@/modules/job-links/skip-reasons/could-not-apply-catalog";
import type { JobLink } from "@/modules/job-links/types";
import { cn } from "@/lib/utils";

export function formatJobApplyBlockedNotice(job: JobLink): string {
  if (!job.applyBlocked) return "";
  const reason = getCouldNotApplyReasonLabel(job.applyBlocked.reason);
  const reporter = job.applyBlocked.flaggedByName?.trim();
  if (reporter) {
    return `${reporter} flagged this job: ${reason}`;
  }
  return `Team flagged: ${reason}`;
}

export function JobApplyBlockedNotice({
  job,
  compact = false,
  className,
}: {
  job: JobLink;
  compact?: boolean;
  className?: string;
}) {
  if (!job.applyBlocked) return null;

  const reason = getCouldNotApplyReasonLabel(job.applyBlocked.reason);
  const reporter = job.applyBlocked.flaggedByName?.trim();

  return (
    <div
      className={cn(
        "rounded-lg border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100",
        compact ? "px-2.5 py-1.5 text-[11px]" : "px-4 py-3 text-sm",
        className,
      )}
      role="status"
    >
      <div className="flex items-start gap-2">
        <Ban className={cn("shrink-0", compact ? "mt-0 h-3 w-3" : "mt-0.5 h-4 w-4")} />
        <div className="min-w-0">
          <p className={cn("font-medium", compact && "leading-tight")}>
            {compact ? "Team flagged" : "Flagged by your team"}
          </p>
          <p className={cn("text-amber-800/90 dark:text-amber-200/90", compact ? "mt-0.5" : "mt-1")}>
            {reason}
          </p>
          {!compact && reporter ? (
            <p className="mt-1 text-xs text-amber-800/75 dark:text-amber-200/70">
              Reported by {reporter}
            </p>
          ) : null}
          {!compact ? (
            <p className="mt-1 text-xs text-amber-800/75 dark:text-amber-200/70">
              Another member already hit a blocker on this link. Review before spending time
              here.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
