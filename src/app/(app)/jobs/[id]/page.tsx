"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { use, useMemo } from "react";
import { ExternalLink } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { getProfilesForBidder } from "@/lib/mock/bidder-profiles";
import { mockProfiles } from "@/lib/mock/data";
import { useJobLinks } from "@/modules/job-links/job-links-context";
import { WorkModeBadge } from "@/modules/job-links/components/work-mode-badge";
import { JobLinkProfileTags } from "@/modules/job-links/components/job-link-profile-tags";
import {
  EligibleBadge,
  SkipReasonBadge,
} from "@/modules/job-links/components/skip-reason-badge";
import { SkipReasonSelect } from "@/modules/job-links/components/skip-reason-select";
import {
  canEditSkipReason,
  getEffectiveProfileSkipReason,
  isJobLinkEligible,
  isJobLinkEligibleForProfile,
} from "@/modules/job-links/utils";
import { JobApplyBlockedManagerSelect } from "@/modules/job-links/components/job-apply-blocked-manager-select";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatPostedDateTime } from "@/lib/utils";
import { isManagerLike } from "@/lib/auth/scope";
import { JobStatus, UserRole } from "@/types";

export default function JobLinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useAuth();
  const { getJobLink, getSkipReasonLabel, refresh } = useJobLinks();
  const job = getJobLink(id);
  if (!job) notFound();

  const isBidder = user?.role === UserRole.BIDDER;
  const canFlagForTeam = user ? isManagerLike(user.role) : false;
  const profiles = useMemo(() => {
    if (!user) return [];
    if (isBidder) return getProfilesForBidder(user.id);
    return mockProfiles;
  }, [user, isBidder]);

  const eligible = isJobLinkEligible(job);
  const canEdit = user ? canEditSkipReason(user.role) : false;
  const eligibleProfiles = profiles.filter((p) =>
    isJobLinkEligibleForProfile(job, p.id),
  );

  return (
    <>
      <PageHeader
        title={job.role}
        description={`${job.company} · ${job.location}`}
        action={
          !isBidder && eligible ? (
            <div className="flex gap-2">
              <Button variant="secondary">Claim job</Button>
              <Link href={`/applications/new?jobId=${job.id}`}>
                <Button>Apply</Button>
              </Link>
            </div>
          ) : undefined
        }
      />

      {canFlagForTeam ? (
        <Card className="mb-6">
          <CardHeader>
            <h3 className="font-semibold text-content">Team status</h3>
            <p className="text-sm text-content-muted">
              Flag known blockers so bidders see the warning in the job pool before they
              spend time on this link.
            </p>
          </CardHeader>
          <CardContent>
            <JobApplyBlockedManagerSelect
              job={job}
              canEdit
              onChanged={refresh}
            />
          </CardContent>
        </Card>
      ) : job.applyBlocked ? (
        <Card className="mb-6 border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20">
          <CardContent className="pt-5">
            <JobApplyBlockedManagerSelect job={job} canEdit={false} />
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <WorkModeBadge mode={job.workMode} />
        {eligible ? (
          <EligibleBadge />
        ) : (
          job.skipReason && <SkipReasonBadge reasonId={job.skipReason} />
        )}
        <StatusBadge status={job.status} />
        {job.salaryRange && <Badge tone="purple">{job.salaryRange}</Badge>}
      </div>

      {profiles.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <h3 className="font-semibold text-content">
              {isBidder ? "Your profiles" : "Profile tags"}
            </h3>
            <p className="text-sm text-content-muted">
              Each profile is evaluated separately — a job may be eligible for one
              profile and skipped for another.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <JobLinkProfileTags job={job} profiles={profiles} />
            {isBidder && eligibleProfiles.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t border-border-muted pt-4">
                {eligibleProfiles.map((profile) => (
                  <Button key={profile.id} size="sm">
                    Apply as {profile.displayName}
                  </Button>
                ))}
              </div>
            )}
            {isBidder && eligibleProfiles.length === 0 && (
              <p className="text-sm text-content-muted">
                None of your profiles can apply to this job.
                {profiles.length === 1 &&
                  getEffectiveProfileSkipReason(job, profiles[0].id) &&
                  ` Reason: ${getSkipReasonLabel(getEffectiveProfileSkipReason(job, profiles[0].id)!)}`}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {!eligible && job.skipReason && !isBidder && (
        <div className="alert-warning mb-6 rounded-lg px-4 py-3 text-sm">
          Not applying: <strong>{getSkipReasonLabel(job.skipReason)}</strong>
          {job.workMode !== "remote" && " — agency policy is remote-only."}
        </div>
      )}

      {canEdit && (
        <Card className="mb-6">
          <CardHeader>
            <h3 className="font-semibold text-content">Skip reason</h3>
            <p className="text-sm text-content-muted">
              Select why this job is skipped, or choose &ldquo;Eligible&rdquo; when you intend to apply.
              Add new reasons — they appear for all bidders.
            </p>
          </CardHeader>
          <CardContent className="max-w-md">
            <SkipReasonSelect
              jobId={job.id}
              value={job.skipReason}
              workMode={job.workMode}
              canEdit={canEdit}
            />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h3 className="font-semibold text-content">Description</h3>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-content-muted">
              {job.description}
            </p>
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-content-subtle">
                Tech stack
              </p>
              <div className="flex flex-wrap gap-2">
                {job.techStack.map((tech) => (
                  <Badge key={tech} tone="blue">
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="font-semibold text-content">Job details</h3>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <DetailRow label="Company" value={job.company} />
            <DetailRow label="Work mode">
              <WorkModeBadge mode={job.workMode} />
            </DetailRow>
            <DetailRow label="Apply?">
              {eligible ? <EligibleBadge /> : <Badge tone="red">Skip</Badge>}
            </DetailRow>
            <DetailRow label="Location" value={job.location} />
            <DetailRow
              label="Employment"
              value={job.employmentType.replace(/_/g, " ")}
              capitalize
            />
            {job.experienceLevel && (
              <DetailRow label="Level" value={job.experienceLevel} />
            )}
            <DetailRow label="Posted" value={formatPostedDateTime(job.postedAt)} />
            <DetailRow label="Scraped" value={formatDateTime(job.scrapedAt)} />
            <DetailRow label="Source" value={job.sourceType} capitalize />
            {job.claimedByName && (
              <DetailRow label="Claimed by" value={job.claimedByName} />
            )}
            <a
              href={job.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-primary hover:underline"
            >
              Open job posting
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function DetailRow({
  label,
  value,
  capitalize,
  children,
}: {
  label: string;
  value?: string;
  capitalize?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-content-muted">{label}</span>
      {children ?? (
        <span className={capitalize ? "capitalize text-content" : "text-content"}>
          {value}
        </span>
      )}
    </div>
  );
}
