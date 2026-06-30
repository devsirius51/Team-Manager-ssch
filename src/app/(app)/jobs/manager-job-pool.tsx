"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  bulkCreateJobs,
  bulkDeleteJobs,
  deleteJob,
  fetchJobPool,
  updateJobProfileTag,
} from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
import { JobLinkSpreadsheet } from "@/components/jobs/job-link-spreadsheet";
import type { JobLinkSpreadsheetRow } from "@/lib/jobs/job-link-utils";
import { countValidSpreadsheetRows } from "@/lib/jobs/job-link-utils";
import { JobLinksFilters } from "@/modules/job-links/components/job-links-filters";
import { JobLinksTable } from "@/modules/job-links/components/job-links-table";
import { useJobPoolUrlState } from "@/modules/job-links/use-job-pool-url-state";
import { useJobPoolSync } from "@/modules/job-links/job-pool-sync";
import type { JobLink } from "@/modules/job-links/types";
import { postedDateFilterLabel } from "@/modules/job-links/date-filter";
import type { JobPoolProfile, JobPoolResponse } from "@/types/jobs-pool";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Profile, ProfileStatus } from "@/types";

function toTableProfile(profile: JobPoolProfile): Profile {
  return {
    id: profile.id,
    providerId: "",
    providerName: "",
    displayName: profile.displayName,
    title: profile.title,
    summary: "",
    skills: [],
    status: profile.status,
    projectCount: 0,
    stats: {
      totalApplications: 0,
      activeApplications: 0,
      interviews: 0,
      wins: 0,
    },
  };
}

export function ManagerJobPool({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const canDeleteJobs = user ? isManagerLike(user.role) : false;
  const {
    filters,
    setFilters,
    page,
    setPage,
    pageSize,
    setPageSize,
    apiFilters,
    poolUrlContext,
  } = useJobPoolUrlState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [addError, setAddError] = useState("");
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [importSkill, setImportSkill] = useState("");
  const [spreadsheetKey, setSpreadsheetKey] = useState(0);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [selectedJobIds, setSelectedJobIds] = useState<Set<string>>(() => new Set());
  const [poolData, setPoolData] = useState<Awaited<ReturnType<typeof fetchJobPool>> | null>(
    null,
  );

  const loadPool = useCallback(async (options?: { background?: boolean }) => {
    if (!options?.background) {
      setLoading(true);
    }
    setError("");
    try {
      const data = await fetchJobPool(apiFilters, page, pageSize);
      setPoolData(data);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load job pool";
      setError(message);
    } finally {
      if (!options?.background) {
        setLoading(false);
      }
    }
  }, [apiFilters, page, pageSize]);

  useEffect(() => {
    void loadPool();
  }, [loadPool]);

  useJobPoolSync(() => {
    void loadPool({ background: true });
  });

  useEffect(() => {
    setSelectedJobIds(new Set());
  }, [apiFilters, pageSize]);

  const handleJobSelect = useCallback((jobId: string, selected: boolean) => {
    setSelectedJobIds((current) => {
      const next = new Set(current);
      if (selected) {
        next.add(jobId);
      } else {
        next.delete(jobId);
      }
      return next;
    });
  }, []);

  const handleSelectAllOnPage = useCallback(
    (selected: boolean) => {
      const pageJobIds = poolData?.jobs.data.map((job) => job.id) ?? [];
      setSelectedJobIds((current) => {
        const next = new Set(current);
        for (const jobId of pageJobIds) {
          if (selected) {
            next.add(jobId);
          } else {
            next.delete(jobId);
          }
        }
        return next;
      });
    },
    [poolData?.jobs.data],
  );

  const profiles = useMemo(
    () => (poolData?.profiles ?? []).map(toTableProfile),
    [poolData?.profiles],
  );

  const activeProfiles = useMemo(
    () => profiles.filter((profile) => profile.status === ProfileStatus.ACTIVE),
    [profiles],
  );

  async function handleJobDelete(job: JobLink) {
    if (
      !window.confirm(
        `Delete "${job.role}" at ${job.company}? Linked applications and interviews will also be removed.`,
      )
    ) {
      return;
    }

    setDeletingJobId(job.id);
    setError("");
    try {
      await deleteJob(job.id);
      if (poolData?.jobs.data.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadPool();
      }
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not delete job");
    } finally {
      setDeletingJobId(null);
    }
  }

  async function handleProfileSkipReasonChange(
    jobId: string,
    profileId: string,
    reason: string | null,
  ) {
    setError("");
    try {
      await updateJobProfileTag(jobId, profileId, { skipReason: reason });
      await loadPool({ background: true });
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Could not update skip reason",
      );
    }
  }

  async function handleProfileStatusChange(
    jobId: string,
    profileId: string,
    status: "not_explored" | "applied" | "could_not_apply",
    failureReason?: string | null,
  ) {
    setError("");
    try {
      await updateJobProfileTag(jobId, profileId, {
        applyStatus: status,
        failureReason,
      });
      await loadPool({ background: true });
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Could not update apply status",
      );
    }
  }

  async function handleBulkJobDelete() {
    const ids = [...selectedJobIds];
    if (ids.length === 0) return;

    if (
      !window.confirm(
        `Delete ${ids.length} job${ids.length === 1 ? "" : "s"}? Linked applications and interviews will also be removed.`,
      )
    ) {
      return;
    }

    setBulkDeleting(true);
    setError("");
    try {
      const result = await bulkDeleteJobs(ids);
      setSelectedJobIds(new Set());

      if (result.failed.length > 0) {
        setError(
          `Deleted ${result.deleted} job${result.deleted === 1 ? "" : "s"}. ${result.failed.length} could not be removed.`,
        );
      }

      if (poolData?.jobs.data.length === result.deleted && page > 1) {
        setPage(page - 1);
      } else {
        await loadPool();
      }
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not delete jobs");
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleSpreadsheetSubmit(rows: JobLinkSpreadsheetRow[]) {
    setAddError("");
    setAddSuccess(null);

    if (!importSkill.trim()) {
      setAddError("Select a skill before saving");
      return;
    }

    if (countValidSpreadsheetRows(rows) === 0) {
      setAddError("Enter at least one valid job link");
      return;
    }

    setAddSubmitting(true);
    try {
      const result = await bulkCreateJobs(rows, importSkill);
      setSpreadsheetKey((current) => current + 1);
      await loadPool();

      const parts: string[] = [];
      if (result.created > 0) {
        parts.push(
          `${result.created} new ${importSkill} job link${result.created === 1 ? "" : "s"} saved`,
        );
      }
      if (result.updated > 0) {
        parts.push(
          `${result.updated} existing link${result.updated === 1 ? "" : "s"} tagged with ${importSkill}`,
        );
      }
      if (result.skipped > 0) {
        parts.push(`${result.skipped} already had ${importSkill}`);
      }
      if (parts.length === 0) {
        parts.push("No changes made");
      }
      if (result.failed.length > 0) {
        parts.push(`${result.failed.length} failed`);
      }
      parts.push("Select another skill to add more links.");
      setAddSuccess(parts.join(" · "));
    } catch (err) {
      setAddError(
        err instanceof ApiRequestError ? err.message : "Could not save job links",
      );
    } finally {
      setAddSubmitting(false);
    }
  }

  const stats = poolData?.stats ?? {
    totalInPeriod: 0,
    applied: 0,
    eligible: 0,
    notExplored: 0,
    couldNotApply: 0,
  };

  const periodLabel = postedDateFilterLabel(filters);
  const profileView =
    filters.profileId && filters.profileId !== "all" ? filters.profileId : null;
  const profileName = profileView
    ? activeProfiles.find((profile) => profile.id === profileView)?.displayName
    : null;

  const poolCounts = poolData?.poolCounts ?? { all: 0, eligible: 0, skipped: 0 };
  const result = poolData?.jobs ?? {
    data: [],
    meta: { page: 1, limit: pageSize, total: 0, totalPages: 1 },
  };

  return (
    <>
      {!embedded ? (
        <PageHeader
          title="Job Pool"
          description="Scraped job pool — team members mark eligibility and applied status per profile."
          action={
            <Button variant="secondary" onClick={() => setShowAddForm(true)}>
              Add job links
            </Button>
          }
        />
      ) : (
        <div className="mb-4 flex justify-end">
          <Button variant="secondary" onClick={() => setShowAddForm(true)}>
            Add job links
          </Button>
        </div>
      )}

      {addSuccess && showAddForm && (
        <p className="mb-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {addSuccess}
        </p>
      )}

      {addSuccess && !showAddForm && (
        <p className="mb-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {addSuccess}
        </p>
      )}

      {error && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {showAddForm && (
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-content">Add job links</h3>
                <p className="mt-1 text-sm text-content-muted">
                  Select a skill, paste links for that skill, parse, and save. The form stays
                  open so you can switch skills and import the next batch.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowAddForm(false);
                  setAddError("");
                  setAddSuccess(null);
                }}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <JobLinkSpreadsheet
              key={spreadsheetKey}
              skills={poolData?.skills ?? []}
              skill={importSkill}
              onSkillChange={setImportSkill}
              submitting={addSubmitting}
              error={addError}
              onCancel={() => {
                setShowAddForm(false);
                setAddError("");
                setAddSuccess(null);
                setImportSkill("");
              }}
              onSubmit={(rows) => void handleSpreadsheetSubmit(rows)}
            />
          </CardContent>
        </Card>
      )}

      <JobLinksFilters
        filters={filters}
        onChange={setFilters}
        poolCounts={poolCounts}
        profileCounts={poolData?.profileCounts}
        profiles={activeProfiles}
        skills={poolData?.skills ?? []}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={filters.postedDatePreset && filters.postedDatePreset !== "all" ? "New in period" : "Total jobs"}
          value={stats.totalInPeriod}
          hint={periodLabel}
          className="p-4"
        />
        <StatCard
          label="Applied"
          value={stats.applied}
          hint={
            profileName
              ? `Marked applied for ${profileName}`
              : "At least one profile applied"
          }
          className="p-4"
        />
        <StatCard
          label="Eligible"
          value={stats.eligible}
          hint={
            profileName
              ? `Marked eligible for ${profileName}`
              : "Marked eligible for at least one profile"
          }
          className="p-4"
        />
        <StatCard
          label="Not explored"
          value={stats.notExplored}
          hint="No application activity yet"
          className="p-4"
        />
        <StatCard
          label="Couldn't apply"
          value={stats.couldNotApply}
          hint="Blocked or failed to apply"
          className="p-4"
        />
      </div>

      {canDeleteJobs && selectedJobIds.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface-muted/40 px-3 py-2">
          <span className="text-sm text-content-secondary">
            {selectedJobIds.size} selected
          </span>
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={bulkDeleting}
            onClick={() => void handleBulkJobDelete()}
          >
            {bulkDeleting ? "Deleting…" : "Delete selected"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={bulkDeleting}
            onClick={() => setSelectedJobIds(new Set())}
          >
            Clear selection
          </Button>
        </div>
      )}

      {loading && !poolData ? (
        <p className="text-sm text-content-muted">Loading job pool…</p>
      ) : (
        <JobLinksTable
          jobs={result.data}
          page={page}
          totalPages={result.meta.totalPages}
          total={result.meta.total}
          limit={result.meta.limit}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          profiles={activeProfiles}
          selectedProfileId={filters.profileId ?? "all"}
          highlightedSkill={filters.skill}
          applyPoolContext={poolUrlContext}
          onJobDelete={canDeleteJobs ? (job) => void handleJobDelete(job) : undefined}
          deletingJobId={deletingJobId}
          selectedJobIds={canDeleteJobs ? selectedJobIds : undefined}
          onJobSelect={canDeleteJobs ? handleJobSelect : undefined}
          onSelectAllOnPage={canDeleteJobs ? handleSelectAllOnPage : undefined}
          onPoolRefresh={() => void loadPool()}
          onJobApplyBlockedChange={() => void loadPool({ background: true })}
          onProfileSkipReasonChange={(jobId, profileId, reason) =>
            void handleProfileSkipReasonChange(jobId, profileId, reason)
          }
          onProfileStatusChange={(jobId, profileId, status, failureReason) =>
            void handleProfileStatusChange(jobId, profileId, status, failureReason)
          }
        />
      )}
    </>
  );
}
