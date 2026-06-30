"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  bulkCreateBidderJobs,
  fetchBidderJobPool,
  updateJobProfileTag,
} from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { isExternalBidder } from "@/lib/bidders/bidder";
import { JobLinkSpreadsheet } from "@/components/jobs/job-link-spreadsheet";
import { JobLinksFilters } from "@/modules/job-links/components/job-links-filters";
import { JobLinksTable } from "@/modules/job-links/components/job-links-table";
import { useJobPoolUrlState } from "@/modules/job-links/use-job-pool-url-state";
import { useJobPoolSync } from "@/modules/job-links/job-pool-sync";
import { postedDateFilterLabel } from "@/modules/job-links/date-filter";
import { PageHeader, StatCard } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Profile, ProfileStatus } from "@/types";
import type { JobPoolProfile } from "@/types/jobs-pool";
import type { JobLinkSpreadsheetRow } from "@/lib/jobs/job-link-utils";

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

interface JobApplicatorViewProps {
  /** Hide page header when embedded in a tabbed manager layout */
  embedded?: boolean;
}

export function JobApplicatorView({ embedded = false }: JobApplicatorViewProps) {
  const { user } = useAuth();
  const canAddLinks = isExternalBidder(user);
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
  const [poolData, setPoolData] = useState<Awaited<ReturnType<typeof fetchBidderJobPool>> | null>(
    null,
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [importSkill, setImportSkill] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState("");
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [spreadsheetKey, setSpreadsheetKey] = useState(0);

  const loadPool = useCallback(async (options?: { background?: boolean }) => {
    if (!options?.background) {
      setLoading(true);
    }
    setError("");
    try {
      const data = await fetchBidderJobPool(apiFilters, page, pageSize);
      setPoolData(data);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load job pool";
      setError(message);
      if (!options?.background) {
        setPoolData(null);
      }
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

  const profiles = useMemo(
    () => (poolData?.profiles ?? []).map(toTableProfile),
    [poolData?.profiles],
  );

  const activeProfiles = useMemo(
    () => profiles.filter((profile) => profile.status === ProfileStatus.ACTIVE),
    [profiles],
  );

  async function handleProfileSkipReasonChange(
    jobId: string,
    profileId: string,
    reason: string | null,
  ) {
    await updateJobProfileTag(jobId, profileId, { skipReason: reason });
    await loadPool();
  }

  async function handleProfileStatusChange(
    jobId: string,
    profileId: string,
    status: "not_explored" | "applied" | "could_not_apply",
    failureReason?: string | null,
  ) {
    await updateJobProfileTag(jobId, profileId, {
      applyStatus: status,
      failureReason,
    });
    await loadPool();
  }

  async function handleSpreadsheetSubmit(rows: JobLinkSpreadsheetRow[]) {
    if (!importSkill.trim()) {
      setAddError("Select a skill before saving");
      return;
    }
    if (rows.length === 0) {
      setAddError("Enter at least one valid job link");
      return;
    }

    setAddSubmitting(true);
    setAddError("");
    setAddSuccess(null);
    try {
      const result = await bulkCreateBidderJobs(rows, importSkill);
      const parts = [
        result.created ? `${result.created} added` : null,
        result.updated ? `${result.updated} updated` : null,
        result.skipped ? `${result.skipped} skipped` : null,
      ].filter(Boolean);
      setAddSuccess(parts.join(" · ") || "Saved");
      setSpreadsheetKey((key) => key + 1);
      await loadPool({ background: true });
    } catch (err) {
      setAddError(
        err instanceof ApiRequestError ? err.message : "Could not save job links",
      );
    } finally {
      setAddSubmitting(false);
    }
  }

  const poolCounts = poolData?.poolCounts ?? { all: 0, eligible: 0, skipped: 0 };
  const stats = poolData?.stats ?? {
    totalInPeriod: 0,
    applied: 0,
    eligible: 0,
    notExplored: 0,
    couldNotApply: 0,
  };
  const periodLabel = postedDateFilterLabel(filters);
  const profileCounts = poolData?.profileCounts;
  const selectedProfileId =
    filters.profileId && filters.profileId !== "all" ? filters.profileId : null;
  const selectedProfile = selectedProfileId
    ? activeProfiles.find((profile) => profile.id === selectedProfileId)
    : null;
  const result = poolData?.jobs ?? {
    data: [],
    meta: { page: 1, limit: pageSize, total: 0, totalPages: 1 },
  };

  return (
    <>
      {!embedded ? (
        <PageHeader
          title="Applications"
          description="Pick a profile, open a job link, capture the filled form with the extension, then submit on the company site."
          action={
            canAddLinks ? (
              <Button variant="secondary" onClick={() => setShowAddForm(true)}>
                Add job links
              </Button>
            ) : undefined
          }
        />
      ) : canAddLinks ? (
        <div className="mb-4 flex justify-end">
          <Button variant="secondary" onClick={() => setShowAddForm(true)}>
            Add job links
          </Button>
        </div>
      ) : null}

      {addSuccess && (
        <p className="mb-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {addSuccess}
        </p>
      )}

      {showAddForm && canAddLinks && (
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-content">Add job links</h3>
                <p className="mt-1 text-sm text-content-muted">
                  Paste links for a skill — they appear in your pool and are billed when you mark applied.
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

      {error && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <JobLinksFilters
        filters={filters}
        onChange={setFilters}
        poolCounts={poolCounts}
        profileCounts={profileCounts}
        profiles={activeProfiles}
        skills={poolData?.skills ?? []}
        hideSourceStatusFilters
        showLinkSourceFilter={canAddLinks}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={
            filters.postedDatePreset && filters.postedDatePreset !== "all"
              ? "New in period"
              : "Total jobs"
          }
          value={stats.totalInPeriod}
          hint={periodLabel}
          className="p-4"
        />
        <StatCard
          label="Applied"
          value={stats.applied}
          hint={
            selectedProfile
              ? `Marked applied for ${selectedProfile.displayName}`
              : "Marked applied for a profile"
          }
          className="p-4"
        />
        <StatCard
          label="Eligible"
          value={stats.eligible}
          hint="Marked eligible, not yet applied"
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
          hint="Tried but blocked or failed"
          className="p-4"
        />
      </div>

      {loading && !poolData ? (
        <p className="text-sm text-content-muted">Loading job pool…</p>
      ) : activeProfiles.length === 0 ? (
        <p className="rounded-lg border border-border-muted bg-surface-muted/40 px-4 py-8 text-center text-sm text-content-muted">
          No profiles assigned yet. Ask your manager to assign bench profiles before reviewing jobs.
        </p>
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
          onProfileSkipReasonChange={(jobId, profileId, reason) =>
            void handleProfileSkipReasonChange(jobId, profileId, reason)
          }
          onProfileStatusChange={(jobId, profileId, status, failureReason) =>
            void handleProfileStatusChange(jobId, profileId, status, failureReason)
          }
          onPoolRefresh={() => void loadPool()}
        />
      )}
    </>
  );
}
