"use client";

import { Profile } from "@/types";
import { JobLink } from "@/modules/job-links/types";
import {
  getEffectiveProfileSkipReason,
  getProfileApplyStatus,
  isProfileMarkedEligible,
} from "@/modules/job-links/utils";
import { PROFILE_APPLY_STATUS_LABELS } from "@/modules/job-links/apply-status";
import { useJobLinks } from "@/modules/job-links/job-links-context";
import { cn } from "@/lib/utils";

interface JobLinkProfileTagsProps {
  job: JobLink;
  profiles: Profile[];
  compact?: boolean;
}

export function JobLinkProfileTags({
  job,
  profiles,
  compact = false,
}: JobLinkProfileTagsProps) {
  const { getSkipReasonLabel } = useJobLinks();

  if (profiles.length === 0) {
    return <span className="text-xs text-content-muted">—</span>;
  }

  return (
    <div className={cn("flex flex-wrap gap-1.5", compact ? "max-w-[240px]" : "gap-2")}>
      {profiles.map((profile) => {
        const applyStatus = getProfileApplyStatus(job, profile.id);
        const markedEligible = isProfileMarkedEligible(job, profile.id);
        const skipReason = getEffectiveProfileSkipReason(job, profile.id);

        const title =
          applyStatus === "applied"
            ? `${profile.displayName}: Applied`
            : applyStatus === "could_not_apply"
              ? `${profile.displayName}: ${PROFILE_APPLY_STATUS_LABELS.could_not_apply}${skipReason ? ` — ${getSkipReasonLabel(skipReason)}` : ""}`
              : markedEligible
                ? `${profile.displayName}: Eligible to apply`
                : skipReason
                  ? `${profile.displayName}: ${getSkipReasonLabel(skipReason)}`
                  : `${profile.displayName}: Not reviewed`;

        return (
          <span
            key={profile.id}
            title={title}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1",
              applyStatus === "applied"
                ? "bg-primary-muted text-primary ring-primary/30"
                : applyStatus === "could_not_apply"
                  ? "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400"
                  : markedEligible
                    ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400"
                    : "bg-surface-muted text-content-muted ring-border",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                applyStatus === "applied"
                  ? "bg-primary"
                  : applyStatus === "could_not_apply"
                    ? "bg-amber-500"
                    : markedEligible
                      ? "bg-emerald-500"
                      : "bg-content-subtle",
              )}
            />
            {compact ? profile.displayName.split(" ")[0] : profile.displayName}
            {applyStatus === "applied" && !compact && (
              <span className="text-[10px] uppercase opacity-80">Applied</span>
            )}
            {applyStatus === "could_not_apply" && !compact && (
              <span className="text-[10px] uppercase opacity-80">Blocked</span>
            )}
          </span>
        );
      })}
    </div>
  );
}
