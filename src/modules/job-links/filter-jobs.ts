import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import { matchesPostedDateFilter } from "@/modules/job-links/date-filter";
import { matchesLinkSourceFilter } from "@/lib/jobs/job-visibility";
import {
  DEFAULT_PAGE_SIZE,
  JobLink,
  JobLinkFilters,
  JobLinkStats,
  PaginatedJobLinks,
} from "@/modules/job-links/types";
import {
  countProfileApplicationStatus,
  getProfileApplyStatus,
  isJobLinkEligible,
  isJobLinkEligibleForProfile,
  matchesEligibility,
} from "@/modules/job-links/utils";

const ORG_JOB_STATUS_PRIORITY: Record<ProfileApplyStatus, number> = {
  applied: 3,
  could_not_apply: 2,
  not_explored: 1,
};

/** Best apply status across all profiles on a job (org-wide pool view). */
export function getOrgJobApplyStatus(job: JobLink): ProfileApplyStatus {
  if (!job.profileTags?.length) return "not_explored";

  let best: ProfileApplyStatus = "not_explored";
  let bestRank = 0;

  for (const tag of job.profileTags) {
    const status = getProfileApplyStatus(job, tag.profileId);
    const rank = ORG_JOB_STATUS_PRIORITY[status];
    if (rank > bestRank) {
      best = status;
      bestRank = rank;
    }
  }

  return best;
}

export function countPoolApplicationStatus(
  jobs: JobLink[],
  options?: { profileId?: string | null },
): JobLinkStats {
  const profileId =
    options?.profileId && options.profileId !== "all" ? options.profileId : null;

  if (profileId) {
    const counts = countProfileApplicationStatus(jobs, profileId);
    const eligible = jobs.filter((job) =>
      isJobLinkEligibleForProfile(job, profileId),
    ).length;

    return {
      totalInPeriod: counts.all,
      applied: counts.applied,
      notExplored: counts.not_explored,
      couldNotApply: counts.could_not_apply,
      eligible,
    };
  }

  let applied = 0;
  let notExplored = 0;
  let couldNotApply = 0;
  let eligible = 0;

  for (const job of jobs) {
    const status = getOrgJobApplyStatus(job);
    if (status === "applied") applied += 1;
    else if (status === "could_not_apply") couldNotApply += 1;
    else notExplored += 1;

    if (isJobLinkEligible(job)) eligible += 1;
  }

  return {
    totalInPeriod: jobs.length,
    applied,
    notExplored,
    couldNotApply,
    eligible,
  };
}

function matchesSearch(job: JobLink, search: string) {
  const q = search.toLowerCase().trim();
  if (!q) return true;
  return (
    job.role.toLowerCase().includes(q) ||
    job.company.toLowerCase().includes(q) ||
    job.location.toLowerCase().includes(q) ||
    job.techStack.some((t) => t.toLowerCase().includes(q))
  );
}

function sortJobs(jobs: JobLink[], sortOrder: JobLinkFilters["sortOrder"] = "newest") {
  const sorted = [...jobs].sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  return sortOrder === "oldest" ? sorted.reverse() : sorted;
}

export function filterJobLinks(
  jobs: JobLink[],
  filters: JobLinkFilters = {},
): JobLink[] {
  const filtered = jobs.filter((job) => {
    if (filters.workMode && filters.workMode !== "all" && job.workMode !== filters.workMode) {
      return false;
    }
    if (
      filters.sourceType &&
      filters.sourceType !== "all" &&
      job.sourceType !== filters.sourceType
    ) {
      return false;
    }
    if (filters.status && filters.status !== "all" && job.status !== filters.status) {
      return false;
    }
    if (
      filters.employmentType &&
      filters.employmentType !== "all" &&
      job.employmentType !== filters.employmentType
    ) {
      return false;
    }
    if (!matchesEligibility(job, filters)) {
      return false;
    }
    if (filters.search && !matchesSearch(job, filters.search)) {
      return false;
    }
    if (!matchesPostedDateFilter(job, filters)) {
      return false;
    }
    if (filters.skill && filters.skill !== "all") {
      const skill = filters.skill.toLowerCase();
      if (!job.techStack.some((tech) => tech.toLowerCase() === skill)) {
        return false;
      }
    }
    if (
      filters.linkSource &&
      filters.linkSource !== "all" &&
      filters.viewerBidderId
    ) {
      if (!matchesLinkSourceFilter(job.addedById, filters, filters.viewerBidderId)) {
        return false;
      }
    }
    return true;
  });

  return sortJobs(filtered, filters.sortOrder);
}

export function paginateJobLinks(
  jobs: JobLink[],
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
): PaginatedJobLinks {
  const total = jobs.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;

  return {
    data: jobs.slice(start, start + limit),
    meta: { page: safePage, limit, total, totalPages },
  };
}

export function computeJobLinkStats(
  jobs: JobLink[],
  options?: { profileId?: string | null },
): JobLinkStats {
  return countPoolApplicationStatus(jobs, options);
}
