import { getMergedJobLinks } from "@/modules/job-links/job-links-store";
import {
  computeJobLinkStats,
  filterJobLinks,
  paginateJobLinks,
} from "@/modules/job-links/filter-jobs";
import { mockJobLinks } from "@/modules/job-links/mock-data";
import {
  DEFAULT_PAGE_SIZE,
  JobLink,
  JobLinkFilters,
  JobLinkStats,
  PaginatedJobLinks,
} from "@/modules/job-links/types";

function getJobsSource(): JobLink[] {
  if (typeof window !== "undefined") return getMergedJobLinks();
  return mockJobLinks;
}

export function listJobLinks(filters: JobLinkFilters = {}): JobLink[] {
  return filterJobLinks(getJobsSource(), filters);
}

export function listJobLinksPaginated(
  filters: JobLinkFilters = {},
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
): PaginatedJobLinks {
  return paginateJobLinks(listJobLinks(filters), page, limit);
}

export function getJobLinkById(id: string): JobLink | undefined {
  return getJobsSource().find((j) => j.id === id);
}

export function getJobLinkStats(): JobLinkStats {
  return computeJobLinkStats(getJobsSource());
}

export async function fetchJobLinksPaginated(
  filters: JobLinkFilters = {},
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
): Promise<PaginatedJobLinks> {
  await new Promise((r) => setTimeout(r, 150));
  return listJobLinksPaginated(filters, page, limit);
}

export async function fetchJobLinkById(id: string): Promise<JobLink | undefined> {
  await new Promise((r) => setTimeout(r, 100));
  return getJobLinkById(id);
}
