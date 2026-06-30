"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { AppliedResumePanel } from "@/components/jobs/applied-resume-panel";
import { JobCouldNotApplyPanel } from "@/components/jobs/job-could-not-apply-panel";
import { JobDescriptionAssistant } from "@/components/jobs/job-description-assistant";
import { ResumeGeneratorWorkspace } from "@/components/resumes/resume-generator-workspace";
import { Button } from "@/components/ui/button";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import { JobLink } from "@/modules/job-links/types";
import type { Profile } from "@/types";
import type { GenerateResumeResult } from "@/types/resume-generation";
import { updateJobProfileTag } from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import { notifyJobPoolChanged } from "@/modules/job-links/job-pool-sync";
import { JobApplyBlockedNotice } from "@/modules/job-links/components/job-apply-blocked-notice";
import { resolveJobMetadataFields } from "@/modules/job-links/display";
import {
  fetchJobApplyPackage,
  type JobApplyPackage,
} from "@/lib/api/applications";
import { cn } from "@/lib/utils";

export interface JobApplyWorkspaceProps {
  job: JobLink;
  profileId: string;
  profiles: Profile[];
  applyStatus?: ProfileApplyStatus;
  initialJobDescription?: string;
  onApplied?: () => void;
  onApplyStatusChange?: () => void;
  backHref?: string;
  showBackLink?: boolean;
  className?: string;
}

export function JobApplyWorkspace({
  job,
  profileId,
  profiles,
  applyStatus = "not_explored",
  initialJobDescription,
  onApplied,
  onApplyStatusChange,
  backHref = "/jobs",
  showBackLink = true,
  className,
}: JobApplyWorkspaceProps) {
  const [jobDescription, setJobDescription] = useState("");
  const [generatedResume, setGeneratedResume] = useState<GenerateResumeResult | null>(null);
  const [applyPackage, setApplyPackage] = useState<JobApplyPackage | null>(null);
  const [packageLoading, setPackageLoading] = useState(false);
  const [packageError, setPackageError] = useState("");
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [localApplyStatus, setLocalApplyStatus] = useState<ProfileApplyStatus | null>(null);

  const effectiveApplyStatus = localApplyStatus ?? applyStatus;
  const alreadyApplied = effectiveApplyStatus === "applied";
  const readOnly = alreadyApplied || effectiveApplyStatus === "could_not_apply";

  const [applied, setApplied] = useState(() => applyStatus === "applied");

  const [displayRole, setDisplayRole] = useState(job.role);
  const [displayCompany, setDisplayCompany] = useState(job.company);

  useEffect(() => {
    setLocalApplyStatus(null);
  }, [applyStatus, job.id, profileId]);

  useEffect(() => {
    setDisplayRole(job.role);
    setDisplayCompany(job.company);
  }, [job.id, job.role, job.company]);

  useEffect(() => {
    const fromSaved = initialJobDescription?.trim();
    const fromJob = job.description?.trim();
    setJobDescription(fromSaved || fromJob || "");
    setGeneratedResume(null);
    setApplyError("");
    setApplied(alreadyApplied);
    setApplyPackage(null);
    setPackageError("");
  }, [job.id, job.description, initialJobDescription, alreadyApplied]);

  useEffect(() => {
    const label = `${displayRole} @ ${displayCompany}`;
    document.title = `${label} · Apply`;
    return () => {
      document.title = "Applications";
    };
  }, [displayRole, displayCompany]);

  useEffect(() => {
    if (!alreadyApplied) return;

    let cancelled = false;
    setPackageLoading(true);
    setPackageError("");

    void fetchJobApplyPackage(job.id, profileId)
      .then((data) => {
        if (cancelled) return;
        setApplyPackage(data.package);
        if (data.package.hasJobDescription) {
          setJobDescription(data.package.jobDescription);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setPackageError(
          err instanceof ApiRequestError
            ? err.message
            : "Could not load saved application",
        );
      })
      .finally(() => {
        if (!cancelled) setPackageLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [alreadyApplied, job.id, profileId]);

  async function handleMarkApplied() {
    if (!profileId || readOnly) return;
    if (!jobDescription.trim()) {
      setApplyError("Paste the job description before applying");
      return;
    }
    if (!generatedResume) {
      setApplyError("Generate a tailored resume before marking as applied");
      return;
    }

    setApplying(true);
    setApplyError("");

    try {
      await updateJobProfileTag(job.id, profileId, {
        applyStatus: "applied",
        applyPackage: {
          jobDescription: jobDescription.trim(),
          downloadId: generatedResume.downloadId,
          resumePdfBase64: generatedResume.pdfBase64,
          resumeFileName: generatedResume.filename,
          resumeLabel: `Tailored for ${displayRole} @ ${displayCompany}`,
        },
      });
      setApplied(true);
      onApplied?.();
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not mark as applied";
      setApplyError(message);
    } finally {
      setApplying(false);
    }
  }

  const activeProfile = profiles.find((profile) => profile.id === profileId);
  const failureReason =
    job.profileTags?.find((tag) => tag.profileId === profileId)?.skipReason ?? null;

  function handleApplyStatusChanged(nextStatus?: ProfileApplyStatus) {
    if (nextStatus) {
      setLocalApplyStatus(nextStatus);
    }
    onApplyStatusChange?.();
    onApplied?.();
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div className="min-w-0">
          {showBackLink ? (
            <div className="mb-2">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1 text-sm text-content-muted hover:text-content"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to job pool
              </Link>
            </div>
          ) : null}
          <h1 id="job-apply-modal-title" className="font-semibold text-content">
            {displayRole}
          </h1>
          <p className="mt-1 text-sm text-content-muted">
            {displayCompany}
            {activeProfile ? ` · ${activeProfile.displayName}` : null}
          </p>
        </div>
        <a
          href={job.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
        >
          Open posting
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {job.applyBlocked && !readOnly ? (
        <JobApplyBlockedNotice job={job} className="mt-4" />
      ) : null}

      {alreadyApplied ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Applied for this profile — saved resume and job description are shown below.
        </div>
      ) : readOnly ? (
        <JobCouldNotApplyPanel
          jobId={job.id}
          profileId={profileId}
          applyStatus={effectiveApplyStatus}
          failureReason={failureReason}
          compact
          className="mt-4"
          onMarked={() => handleApplyStatusChanged("could_not_apply")}
        />
      ) : null}

      <div className="mt-4 flex-1 overflow-y-auto">
        {alreadyApplied ? (
          <div className="space-y-5">
            {packageLoading ? (
              <p className="text-sm text-content-muted">Loading saved application…</p>
            ) : null}
            {packageError ? (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {packageError}
              </p>
            ) : null}
            {applyPackage ? (
              <>
                <AppliedResumePanel pkg={applyPackage} compact />
                <div className="lg:max-w-xl">
                  <JobDescriptionAssistant
                    jobId={job.id}
                    profileId={profileId}
                    jobDescription={jobDescription}
                    compact
                  />
                </div>
              </>
            ) : null}
          </div>
        ) : readOnly ? null : (
          <div className="grid gap-5 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <ResumeGeneratorWorkspace
                profiles={profiles}
                profileId={profileId}
                lockProfile
                readOnly={readOnly}
                jobDescription={jobDescription}
                onJobDescriptionChange={setJobDescription}
                jobId={job.id}
                jobRole={job.role}
                jobCompany={job.company}
                jobUrl={job.url}
                autoDownloadOnGenerate={false}
                compact
                onGenerated={
                  readOnly
                    ? undefined
                    : (result) => {
                        setGeneratedResume(result);
                        const resolved = resolveJobMetadataFields({
                          role: job.role,
                          company: job.company,
                          extractedRole: result.jobTitle,
                          extractedCompany: result.companyName,
                        });
                        if (resolved.role) setDisplayRole(resolved.role);
                        if (resolved.company) setDisplayCompany(resolved.company);
                        notifyJobPoolChanged({ jobId: job.id, profileId });
                      }
                }
              />
            </div>
            <div className="lg:col-span-2 space-y-5">
              <JobDescriptionAssistant
                jobId={job.id}
                profileId={profileId}
                jobDescription={jobDescription}
                compact
              />
              {!readOnly ? (
                <JobCouldNotApplyPanel
                  jobId={job.id}
                  profileId={profileId}
                  applyStatus={effectiveApplyStatus}
                  failureReason={failureReason}
                  compact
                  onMarked={() => handleApplyStatusChanged("could_not_apply")}
                />
              ) : null}
            </div>
          </div>
        )}
      </div>

      {!readOnly && generatedResume ? (
        <div className="mt-4 rounded-lg border border-primary/30 bg-primary-muted/20 px-4 py-3 text-sm">
          <p className="font-medium text-content">
            Resume ready for{" "}
            <span className="text-primary">
              {displayRole} @ {displayCompany}
            </span>
          </p>
          <p className="mt-1 text-xs text-content-muted">
            Saves to a folder named after the company (and role), with the file named{" "}
            {activeProfile?.displayName ?? "your profile"}.pdf — use{" "}
            <strong>Choose save folder</strong> once, then download from each tab.
          </p>
        </div>
      ) : null}

      {!readOnly ? (
        <div className="mt-4 border-t border-border pt-4">
          {applyError ? (
            <p className="mb-2 text-sm text-red-600 dark:text-red-400" role="alert">
              {applyError}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-content-muted">
              Paste the portal job description, generate a resume, then mark applied to save both.
            </p>
            <Button
              type="button"
              disabled={applying || applied || !generatedResume}
              onClick={() => void handleMarkApplied()}
            >
              {applied ? (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Applied
                </>
              ) : applying ? (
                "Saving role & application…"
              ) : (
                "Mark as applied"
              )}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
