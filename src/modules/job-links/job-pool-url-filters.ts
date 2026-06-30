import type { ReadonlyURLSearchParams } from "next/navigation";
import type { JobLinkFilters } from "@/modules/job-links/types";
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/modules/job-links/types";
import { parseJobLinkFiltersFromSearchParams, appendJobLinkFiltersToSearchParams } from "@/modules/job-links/parse-pool-filters";

export interface JobPoolUrlState {
  filters: JobLinkFilters;
  page: number;
  pageSize: number;
}

function parsePage(value: string | null): number {
  return Math.max(1, Number(value ?? "1") || 1);
}

function parsePageSize(value: string | null): number {
  const parsed = Number(value ?? String(DEFAULT_PAGE_SIZE)) || DEFAULT_PAGE_SIZE;
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(parsed)
    ? parsed
    : DEFAULT_PAGE_SIZE;
}

export function readJobPoolStateFromUrl(
  searchParams: Pick<URLSearchParams, "get"> | ReadonlyURLSearchParams,
): JobPoolUrlState {
  const parsed = parseJobLinkFiltersFromSearchParams(
    new URLSearchParams(searchParams.toString()),
  );

  return {
    filters: {
      eligibility: parsed.eligibility ?? "all",
      sortOrder: parsed.sortOrder ?? "newest",
      profileId: parsed.profileId ?? "all",
      skill: parsed.skill,
      search: parsed.search,
      workMode: parsed.workMode,
      sourceType: parsed.sourceType,
      status: parsed.status,
      employmentType: parsed.employmentType,
      postedDatePreset: parsed.postedDatePreset,
      postedOn: parsed.postedOn,
      postedFrom: parsed.postedFrom,
      postedTo: parsed.postedTo,
    },
    page: parsePage(searchParams.get("page")),
    pageSize: parsePageSize(searchParams.get("limit")),
  };
}

/** @deprecated use readJobPoolStateFromUrl */
export function readJobPoolFiltersFromUrl(
  searchParams: Pick<URLSearchParams, "get"> | ReadonlyURLSearchParams,
): Pick<JobLinkFilters, "profileId" | "skill"> {
  const { filters } = readJobPoolStateFromUrl(searchParams);
  return {
    profileId: filters.profileId ?? "all",
    skill: filters.skill ?? "all",
  };
}

export function jobPoolPageHref(options?: {
  profileId?: string | "all";
  skill?: string | "all";
  search?: string;
  page?: number;
  pageSize?: number;
}): string {
  const params = new URLSearchParams();

  if (options?.profileId && options.profileId !== "all") {
    params.set("profileId", options.profileId);
  }
  if (options?.skill && options.skill !== "all") {
    params.set("skill", options.skill);
  }
  if (options?.search?.trim()) {
    params.set("search", options.search.trim());
  }
  if (options?.page && options.page > 1) {
    params.set("page", String(options.page));
  }
  if (options?.pageSize && options.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("limit", String(options.pageSize));
  }

  const qs = params.toString();
  return qs ? `/jobs?${qs}` : "/jobs";
}

export function writeJobPoolStateToUrl(
  pathname: string,
  state: JobPoolUrlState,
  existing: URLSearchParams,
): string {
  const params = new URLSearchParams(existing.toString());
  const { filters, page, pageSize } = state;

  appendJobLinkFiltersToSearchParams(params, filters);

  if (page > 1) {
    params.set("page", String(page));
  } else {
    params.delete("page");
  }

  if (pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("limit", String(pageSize));
  } else {
    params.delete("limit");
  }

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** @deprecated use writeJobPoolStateToUrl */
export function writeJobPoolFiltersToUrl(
  pathname: string,
  filters: JobLinkFilters,
  existing: URLSearchParams,
): string {
  return writeJobPoolStateToUrl(
    pathname,
    { filters, page: 1, pageSize: DEFAULT_PAGE_SIZE },
    existing,
  );
}

export function buildInitialJobPoolState(
  searchParams: Pick<URLSearchParams, "get"> | ReadonlyURLSearchParams,
  defaults?: Partial<JobLinkFilters>,
): JobPoolUrlState {
  const fromUrl = readJobPoolStateFromUrl(searchParams);

  return {
    ...fromUrl,
    filters: {
      ...fromUrl.filters,
      ...defaults,
      profileId: fromUrl.filters.profileId ?? defaults?.profileId ?? "all",
      skill: fromUrl.filters.skill ?? defaults?.skill,
      search: fromUrl.filters.search ?? defaults?.search,
    },
  };
}

/** @deprecated use buildInitialJobPoolState */
export function buildInitialJobPoolFilters(
  searchParams: Pick<URLSearchParams, "get"> | ReadonlyURLSearchParams,
  defaults?: Partial<JobLinkFilters>,
): JobLinkFilters {
  return buildInitialJobPoolState(searchParams, defaults).filters;
}

export function jobPoolStateMatchesUrl(
  state: JobPoolUrlState,
  searchParams: Pick<URLSearchParams, "get">,
): boolean {
  const fromUrl = readJobPoolStateFromUrl(searchParams);
  const stateFilters = { ...state.filters };
  const urlFilters = { ...fromUrl.filters };
  return (
    JSON.stringify(stateFilters) === JSON.stringify(urlFilters) &&
    state.page === fromUrl.page &&
    state.pageSize === fromUrl.pageSize
  );
}

export type ManagerJobsTab = "pool" | "apply";

export function readManagerJobsTab(
  searchParams: Pick<URLSearchParams, "get"> | ReadonlyURLSearchParams,
): ManagerJobsTab {
  return searchParams.get("tab") === "apply" ? "apply" : "pool";
}

export function writeManagerJobsTab(params: URLSearchParams, tab: ManagerJobsTab): void {
  if (tab === "apply") {
    params.set("tab", "apply");
  } else {
    params.delete("tab");
  }
}

export function managerJobsPageHref(options?: {
  tab?: ManagerJobsTab;
  profileId?: string | "all";
  skill?: string | "all";
  search?: string;
  page?: number;
  pageSize?: number;
}): string {
  const params = new URLSearchParams();
  if (options?.tab === "apply") {
    params.set("tab", "apply");
  }
  if (options?.profileId && options.profileId !== "all") {
    params.set("profileId", options.profileId);
  }
  if (options?.skill && options.skill !== "all") {
    params.set("skill", options.skill);
  }
  if (options?.search?.trim()) {
    params.set("search", options.search.trim());
  }
  if (options?.page && options.page > 1) {
    params.set("page", String(options.page));
  }
  if (options?.pageSize && options.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("limit", String(options.pageSize));
  }
  const qs = params.toString();
  return qs ? `/jobs?${qs}` : "/jobs";
}

const FILTER_KEYS_THAT_RESET_PAGE: (keyof JobLinkFilters)[] = [
  "profileId",
  "skill",
  "search",
  "eligibility",
  "sortOrder",
  "postedDatePreset",
  "postedOn",
  "postedFrom",
  "postedTo",
  "workMode",
  "sourceType",
  "status",
  "employmentType",
];

export function shouldResetJobPoolPage(
  prev: JobLinkFilters,
  next: JobLinkFilters,
): boolean {
  return FILTER_KEYS_THAT_RESET_PAGE.some((key) => prev[key] !== next[key]);
}
