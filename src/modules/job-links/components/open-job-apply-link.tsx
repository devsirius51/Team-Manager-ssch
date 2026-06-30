"use client";

import { ExternalLink } from "lucide-react";
import { postApplyContextToExtension } from "@/lib/extension/apply-context";
import { JobLink } from "@/modules/job-links/types";
import { resolveApplyProfile } from "@/modules/job-links/utils";
import { Profile } from "@/types";
import { cn } from "@/lib/utils";

interface OpenJobApplyLinkProps {
  job: JobLink;
  profiles: Profile[];
  selectedProfileId: string | "all";
  className?: string;
  onOpen?: () => void;
}

export function OpenJobApplyLink({
  job,
  profiles,
  selectedProfileId,
  className,
  onOpen,
}: OpenJobApplyLinkProps) {
  const profile = resolveApplyProfile(job, profiles, selectedProfileId);
  const needsProfile = profile == null;

  function handleOpen(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (!profile) return;

    postApplyContextToExtension({
      jobId: job.id,
      profileId: profile.id,
      jobTitle: job.role,
      company: job.company,
      profileName: profile.displayName,
      jobUrl: job.url,
    });

    window.open(job.url, "_blank", "noopener,noreferrer");
    onOpen?.();
  }

  return (
    <a
      href={job.url}
      target="_blank"
      rel="noreferrer"
      onClick={handleOpen}
      title={
        needsProfile
          ? "Select a profile in the filter bar (or mark one eligible for this job) before opening."
          : `Apply as ${profile.displayName}`
      }
      aria-disabled={needsProfile}
      className={cn(
        "inline-flex items-center gap-1 text-xs text-primary hover:underline",
        needsProfile && "pointer-events-none opacity-50",
        className,
      )}
    >
      Open
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}
