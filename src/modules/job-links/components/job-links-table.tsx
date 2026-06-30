"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { ExternalLink, FileText, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { canApplyForJobs, isManagerLike } from "@/lib/auth/scope";
import { fetchApplicationCaptures } from "@/lib/api/application-captures";
import { getProfilesForBidder } from "@/lib/mock/bidder-profiles";
import { mockProfiles } from "@/lib/mock/data";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { JobPoolStatusCell } from "@/modules/job-links/components/job-pool-status-cell";
import { getJobPoolRowClassName, POOL_STATUS_COLUMN_CLASS } from "@/modules/job-links/job-pool-status-styles";
import { CopyJobLinkButton } from "@/modules/job-links/components/copy-job-link-button";
import { OpenJobApplyLink } from "@/modules/job-links/components/open-job-apply-link";
import { JobCapturesButton } from "@/modules/job-links/components/job-captures-gallery-modal";
import { JobLinkProfileTags } from "@/modules/job-links/components/job-link-profile-tags";
import { TechStackCell } from "@/modules/job-links/components/tech-stack-cell";
import {
  buildJobCaptureIndex,
  getJobCaptures,
} from "@/modules/job-links/capture-index";
import { JobLink } from "@/modules/job-links/types";
import { PAGE_SIZE_OPTIONS } from "@/modules/job-links/types";
import {
  canEditSkipReason,
  getProfileApplyStatus,
  isProfileMarkedEligible,
} from "@/modules/job-links/utils";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import { formatJobLinkCell, isJobLinkPlaceholder } from "@/modules/job-links/display";
import { formatPostedDateTime } from "@/lib/utils";
import { REPORTING_TIMEZONE_LABEL } from "@/lib/reporting/timezone";
import { EmptyState } from "@/components/ui/page-header";
import { JobApplyPackageModal } from "@/components/jobs/job-apply-package-modal";
import { jobApplyPageHref } from "@/modules/job-links/job-apply-routes";
import { useJobPoolSync } from "@/modules/job-links/job-pool-sync";
import { Profile } from "@/types";
import type { ApplicationCaptureListItem } from "@/types/application-captures";
import { cn } from "@/lib/utils";

interface JobLinksTableProps {
  jobs: JobLink[];
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (limit: number) => void;
  profiles?: Profile[];
  selectedProfileId?: string | "all";
  onProfileSkipReasonChange?: (
    jobId: string,
    profileId: string,
    reason: string | null,
  ) => void;
  onProfileStatusChange?: (
    jobId: string,
    profileId: string,
    status: ProfileApplyStatus,
    failureReason?: string | null,
  ) => void;
  onJobDelete?: (job: JobLink) => void;
  onJobApplyBlockedChange?: () => void;
  deletingJobId?: string | null;
  selectedJobIds?: ReadonlySet<string>;
  onJobSelect?: (jobId: string, selected: boolean) => void;
  onSelectAllOnPage?: (selected: boolean) => void;
  /** Active skill filter — highlights matching tag on multi-skill jobs */
  highlightedSkill?: string | "all";
  /** Pool URL context preserved when opening apply pages */
  applyPoolContext?: {
    skill?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  };
  onPoolRefresh?: () => void;
}

export function JobLinksTable({
  jobs,
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onPageSizeChange,
  profiles: profilesProp,
  selectedProfileId = "all",
  onProfileSkipReasonChange,
  onProfileStatusChange,
  onJobDelete,
  onJobApplyBlockedChange,
  deletingJobId,
  selectedJobIds,
  onJobSelect,
  onSelectAllOnPage,
  highlightedSkill,
  applyPoolContext,
  onPoolRefresh,
}: JobLinksTableProps) {
  const { user } = useAuth();
  const canEditSkip = user ? canEditSkipReason(user.role) : false;
  const canApply = user ? canApplyForJobs(user.role) : false;
  const canManageJobRows = user ? isManagerLike(user.role) : false;
  const showJobDelete = Boolean(onJobDelete && canManageJobRows);
  const selectionEnabled = Boolean(
    showJobDelete && selectedJobIds && onJobSelect && onSelectAllOnPage,
  );
  const selectAllRef = useRef<HTMLInputElement>(null);

  const pageJobIds = useMemo(() => jobs.map((job) => job.id), [jobs]);
  const selectedOnPageCount = useMemo(
    () => (selectedJobIds ? pageJobIds.filter((id) => selectedJobIds.has(id)).length : 0),
    [pageJobIds, selectedJobIds],
  );
  const allOnPageSelected =
    selectionEnabled && pageJobIds.length > 0 && selectedOnPageCount === pageJobIds.length;
  const someOnPageSelected =
    selectionEnabled && selectedOnPageCount > 0 && selectedOnPageCount < pageJobIds.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someOnPageSelected;
    }
  }, [someOnPageSelected]);

  const profiles =
    profilesProp ??
    (user && canApplyForJobs(user.role)
      ? getProfilesForBidder(user.id)
      : mockProfiles);

  const profileView =
    selectedProfileId !== "all" &&
    profiles.some((p) => p.id === selectedProfileId);
  const activeProfileId = profileView ? selectedProfileId : null;
  const showStatusColumn = canManageJobRows || (activeProfileId != null && canApply);
  const showResumeColumn = profileView && activeProfileId != null && canApply;

  const [packageModal, setPackageModal] = useState<{
    job: JobLink;
    profileId: string;
  } | null>(null);
  const [openedJobId, setOpenedJobId] = useState<string | null>(null);

  useEffect(() => {
    setOpenedJobId(null);
  }, [activeProfileId, page]);

  const [captures, setCaptures] = useState<ApplicationCaptureListItem[]>([]);

  const loadCaptures = useCallback(() => {
    void fetchApplicationCaptures({
      profileId: activeProfileId ?? undefined,
    })
      .then((data) => setCaptures(data.captures))
      .catch(() => setCaptures([]));
  }, [activeProfileId]);

  useEffect(() => {
    loadCaptures();
  }, [loadCaptures, page]);

  useJobPoolSync(loadCaptures);

  const captureIndex = useMemo(
    () => buildJobCaptureIndex(captures, activeProfileId),
    [captures, activeProfileId],
  );

  function applyHref(jobId: string, profileId: string) {
    return jobApplyPageHref(jobId, profileId, {
      skill: applyPoolContext?.skill ?? highlightedSkill,
      search: applyPoolContext?.search,
      page: applyPoolContext?.page,
      pageSize: applyPoolContext?.pageSize,
    });
  }

  const paginationProps = {
    page,
    totalPages,
    total,
    limit,
    onPageChange,
    rowsPerPageOptions: PAGE_SIZE_OPTIONS,
    onRowsPerPageChange: onPageSizeChange,
  };

  if (total === 0) {
    return (
      <EmptyState
        title="No jobs match your filters"
        description="Try changing eligibility, profile, or date filters."
      />
    );
  }

  return (
    <DataTable>
      <Pagination variant="top" {...paginationProps} />
      <Table>
        <thead>
          <tr>
            {selectionEnabled && (
              <Th className="w-10 text-center">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={(event) => onSelectAllOnPage?.(event.target.checked)}
                  className="rounded border-border"
                  aria-label="Select all jobs on this page"
                />
              </Th>
            )}
            <Th className="w-10 text-center">No</Th>
            <Th className="max-w-[11rem]">Role</Th>
            <Th className="max-w-[9rem]">Company</Th>
            {!profileView && profiles.length > 0 && <Th>Profiles</Th>}
            {showResumeColumn && <Th className="w-[88px]">Resume</Th>}
            {showStatusColumn && (
              <Th className={cn("px-1.5", POOL_STATUS_COLUMN_CLASS)}>Status</Th>
            )}
            <Th>Tech stack</Th>
            <Th>Posted ({REPORTING_TIMEZONE_LABEL})</Th>
            <Th>Source</Th>
            <Th className="w-[72px]">Screenshot</Th>
            <Th>Link</Th>
            <Th className={showJobDelete ? "w-[120px]" : "w-[72px]"}></Th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job, index) => {
            const rowNumber = (page - 1) * limit + index + 1;
            const roleLabel = formatJobLinkCell(job.role);
            const companyLabel = formatJobLinkCell(job.company);
            const roleIsPlaceholder = isJobLinkPlaceholder(job.role);
            const companyIsPlaceholder = isJobLinkPlaceholder(job.company);
            const applyStatus = activeProfileId
              ? getProfileApplyStatus(job, activeProfileId)
              : null;
            const applied = applyStatus === "applied";
            const markedEligible = activeProfileId
              ? isProfileMarkedEligible(job, activeProfileId)
              : false;
            const teamFlagged =
              Boolean(job.applyBlocked) &&
              (!activeProfileId || applyStatus === "not_explored");

            return (
              <tr
                key={job.id}
                className={getJobPoolRowClassName({
                  applyStatus,
                  hasProfileFilter: Boolean(activeProfileId),
                  teamFlagged,
                  opened: openedJobId === job.id,
                })}
              >
                {selectionEnabled && (
                  <Td className="text-center">
                    <input
                      type="checkbox"
                      checked={selectedJobIds?.has(job.id) ?? false}
                      onChange={(event) => onJobSelect?.(job.id, event.target.checked)}
                      disabled={deletingJobId === job.id}
                      className="rounded border-border"
                      aria-label={`Select ${job.role}`}
                    />
                  </Td>
                )}
                <Td className="text-center text-xs tabular-nums text-content-muted">
                  {rowNumber}
                </Td>
                <Td className="max-w-[11rem]">
                  {canApply && activeProfileId ? (
                    <Link
                      href={applyHref(job.id, activeProfileId)}
                      title={roleLabel}
                      className={cn(
                        "block truncate font-medium hover:underline",
                        applied || markedEligible
                          ? "text-primary"
                          : "text-content-secondary",
                        roleIsPlaceholder && "italic text-content-muted",
                      )}
                    >
                      {roleLabel}
                    </Link>
                  ) : (
                    <Link
                      href={`/jobs/${job.id}`}
                      title={roleLabel}
                      className={cn(
                        "block truncate font-medium hover:underline",
                        applied || markedEligible
                          ? "text-primary"
                          : "text-content-secondary",
                        roleIsPlaceholder && "italic text-content-muted",
                      )}
                    >
                      {roleLabel}
                    </Link>
                  )}
                  <p className="mt-0.5 truncate text-[11px] text-content-muted">{job.location}</p>
                </Td>
                <Td
                  className={cn(
                    "max-w-[9rem] truncate whitespace-nowrap",
                    companyIsPlaceholder && "italic text-content-muted",
                  )}
                >
                  <span title={companyLabel}>{companyLabel}</span>
                </Td>

                {!profileView && profiles.length > 0 && (
                  <Td>
                    <JobLinkProfileTags job={job} profiles={profiles} compact />
                  </Td>
                )}

                {showResumeColumn && activeProfileId && (
                  <Td>
                    {applyStatus === "not_explored" ? (
                      <Link
                        href={applyHref(job.id, activeProfileId)}
                        className="inline-flex h-8 items-center rounded-lg border border-border bg-surface-elevated px-2 text-xs font-medium text-content-secondary shadow-sm hover:bg-surface-muted"
                      >
                        <FileText className="mr-1 h-3.5 w-3.5" />
                        Resume
                      </Link>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-8 px-2"
                        disabled
                        title={
                          applyStatus === "applied"
                            ? "Already applied"
                            : "Marked as couldn't apply"
                        }
                      >
                        <FileText className="mr-1 h-3.5 w-3.5" />
                        Resume
                      </Button>
                    )}
                  </Td>
                )}

                {showStatusColumn && (
                  <Td className={cn("px-1.5 align-top", POOL_STATUS_COLUMN_CLASS)}>
                    <JobPoolStatusCell
                      job={job}
                      profileId={activeProfileId}
                      canApply={canApply}
                      canManage={canManageJobRows}
                      canEditSkip={canEditSkip}
                      onProfileStatusChange={onProfileStatusChange}
                      onProfileSkipReasonChange={onProfileSkipReasonChange}
                      onJobApplyBlockedChange={onJobApplyBlockedChange}
                    />
                  </Td>
                )}

                <Td>
                  <TechStackCell
                    stack={job.techStack}
                    highlightedSkill={highlightedSkill}
                  />
                </Td>
                <Td className="max-w-[180px] whitespace-normal text-xs text-content-muted">
                  {formatPostedDateTime(job.postedAt)}
                </Td>

                <Td className="whitespace-nowrap text-xs capitalize">{job.sourceType}</Td>
                <Td>
                  <JobCapturesButton
                    captures={getJobCaptures(captureIndex, job.id, activeProfileId)}
                  />
                </Td>
                <Td>
                  <div className="flex items-center gap-0.5">
                    {canApply ? (
                      <OpenJobApplyLink
                        job={job}
                        profiles={profiles}
                        selectedProfileId={selectedProfileId}
                        onOpen={() => setOpenedJobId(job.id)}
                      />
                    ) : (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setOpenedJobId(job.id)}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <CopyJobLinkButton url={job.url} />
                  </div>
                </Td>
                <Td>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={!applied || !activeProfileId}
                      title={
                        !activeProfileId
                          ? "Select a profile to view details"
                          : !applied
                            ? "Available after marking as applied"
                            : "View saved resume and job description"
                      }
                      onClick={() => {
                        if (!activeProfileId) return;
                        setPackageModal({ job, profileId: activeProfileId });
                      }}
                    >
                      Details
                    </Button>
                    {showJobDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                        disabled={deletingJobId === job.id}
                        onClick={() => onJobDelete?.(job)}
                        aria-label={`Delete ${job.role}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <Pagination variant="bottom" {...paginationProps} />

      {packageModal ? (
        <JobApplyPackageModal
          open
          onClose={() => setPackageModal(null)}
          jobId={packageModal.job.id}
          profileId={packageModal.profileId}
          fallbackTitle={packageModal.job.role}
          fallbackCompany={packageModal.job.company}
          fallbackJobUrl={packageModal.job.url}
        />
      ) : null}
    </DataTable>
  );
}
