"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  addCustomSkipReason,
  getAllSkipReasons,
  getSkipReasonLabel,
} from "@/modules/job-links/skip-reasons/catalog";
import { SkipReasonOption } from "@/modules/job-links/skip-reasons/types";
import {
  getMergedJobLinkById,
  getMergedJobLinks,
  setJobSkipReason as persistJobSkipReason,
  setProfileApplyStatus as persistProfileApplyStatus,
  setProfileApplied as persistProfileApplied,
  setProfileSkipReason as persistProfileSkipReason,
} from "@/modules/job-links/job-links-store";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import {
  DEFAULT_PAGE_SIZE,
  JobLink,
  JobLinkFilters,
  JobLinkStats,
  PaginatedJobLinks,
} from "@/modules/job-links/types";
import {
  computeJobLinkStats,
  filterJobLinks,
  paginateJobLinks,
} from "@/modules/job-links/filter-jobs";

interface JobLinksContextValue {
  skipReasons: SkipReasonOption[];
  revision: number;
  refresh: () => void;
  addSkipReason: (label: string) => SkipReasonOption;
  setJobSkipReason: (jobId: string, skipReason: string | null) => void;
  setProfileApplied: (jobId: string, profileId: string, applied: boolean) => void;
  setProfileApplyStatus: (
    jobId: string,
    profileId: string,
    status: ProfileApplyStatus,
    failureReason?: string | null,
  ) => void;
  setProfileSkipReason: (
    jobId: string,
    profileId: string,
    skipReason: string | null,
  ) => void;
  getSkipReasonLabel: (reasonId: string) => string;
  getJobLink: (id: string) => JobLink | undefined;
  listJobLinks: (filters?: JobLinkFilters) => JobLink[];
  listJobLinksPaginated: (
    filters?: JobLinkFilters,
    page?: number,
    limit?: number,
  ) => PaginatedJobLinks;
  getStats: () => JobLinkStats;
}

const JobLinksContext = createContext<JobLinksContextValue | null>(null);

export function JobLinksProvider({ children }: { children: React.ReactNode }) {
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((r) => r + 1), []);

  const skipReasons = useMemo(() => getAllSkipReasons(), [revision]);

  const addSkipReason = useCallback(
    (label: string) => {
      const created = addCustomSkipReason(label);
      refresh();
      return created;
    },
    [refresh],
  );

  const setJobSkipReason = useCallback(
    (jobId: string, skipReason: string | null) => {
      persistJobSkipReason(jobId, skipReason);
      refresh();
    },
    [refresh],
  );

  const setProfileApplied = useCallback(
    (jobId: string, profileId: string, applied: boolean) => {
      persistProfileApplied(jobId, profileId, applied);
      refresh();
    },
    [refresh],
  );

  const setProfileApplyStatus = useCallback(
    (
      jobId: string,
      profileId: string,
      status: ProfileApplyStatus,
      failureReason?: string | null,
    ) => {
      persistProfileApplyStatus(jobId, profileId, status, failureReason);
      refresh();
    },
    [refresh],
  );

  const setProfileSkipReason = useCallback(
    (jobId: string, profileId: string, skipReason: string | null) => {
      persistProfileSkipReason(jobId, profileId, skipReason);
      refresh();
    },
    [refresh],
  );

  const listJobLinks = useCallback(
    (filters?: JobLinkFilters) => filterJobLinks(getMergedJobLinks(), filters),
    [revision],
  );

  const listJobLinksPaginated = useCallback(
    (filters: JobLinkFilters = {}, page = 1, limit = DEFAULT_PAGE_SIZE): PaginatedJobLinks =>
      paginateJobLinks(filterJobLinks(getMergedJobLinks(), filters), page, limit),
    [revision],
  );

  const getStats = useCallback(
    (): JobLinkStats => computeJobLinkStats(getMergedJobLinks()),
    [revision],
  );

  const value = useMemo(
    () => ({
      skipReasons,
      revision,
      refresh,
      addSkipReason,
      setJobSkipReason,
      setProfileApplied,
      setProfileApplyStatus,
      setProfileSkipReason,
      getSkipReasonLabel: (id: string) => getSkipReasonLabel(id, skipReasons),
      getJobLink: (id: string) => getMergedJobLinkById(id),
      listJobLinks,
      listJobLinksPaginated,
      getStats,
    }),
    [
      skipReasons,
      revision,
      refresh,
      addSkipReason,
      setJobSkipReason,
      setProfileApplied,
      setProfileApplyStatus,
      setProfileSkipReason,
      listJobLinks,
      listJobLinksPaginated,
      getStats,
    ],
  );

  return (
    <JobLinksContext.Provider value={value}>{children}</JobLinksContext.Provider>
  );
}

export function useJobLinks() {
  const ctx = useContext(JobLinksContext);
  if (!ctx) throw new Error("useJobLinks must be used within JobLinksProvider");
  return ctx;
}
