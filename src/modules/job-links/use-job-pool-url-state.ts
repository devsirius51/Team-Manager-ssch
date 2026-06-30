"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  buildInitialJobPoolState,
  jobPoolStateMatchesUrl,
  readJobPoolStateFromUrl,
  shouldResetJobPoolPage,
  writeJobPoolStateToUrl,
  type JobPoolUrlState,
} from "@/modules/job-links/job-pool-url-filters";
import type { JobLinkFilters } from "@/modules/job-links/types";

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export interface UseJobPoolUrlStateResult {
  filters: JobLinkFilters;
  setFilters: (
    next: JobLinkFilters | ((prev: JobLinkFilters) => JobLinkFilters),
  ) => void;
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  /** Filters with debounced search — use for API fetches */
  apiFilters: JobLinkFilters;
  poolUrlContext: {
    profileId?: string;
    skill?: string;
    search?: string;
    page: number;
    pageSize: number;
  };
}

export function useJobPoolUrlState(
  defaults?: Partial<JobLinkFilters>,
): UseJobPoolUrlStateResult {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initial = buildInitialJobPoolState(searchParams, defaults);
  const [filters, setFiltersState] = useState<JobLinkFilters>(initial.filters);

  const urlPaging = useMemo(
    () => readJobPoolStateFromUrl(searchParams),
    [searchParams],
  );
  const page = urlPaging.page;
  const pageSize = urlPaging.pageSize;

  const debouncedSearch = useDebouncedValue(filters.search ?? "", 400);

  const apiFilters = useMemo(
    () => ({
      ...filters,
      search: debouncedSearch.trim() || undefined,
    }),
    [filters, debouncedSearch],
  );

  const poolUrlContext = useMemo(
    () => ({
      profileId:
        filters.profileId && filters.profileId !== "all"
          ? filters.profileId
          : undefined,
      skill: filters.skill && filters.skill !== "all" ? filters.skill : undefined,
      search: debouncedSearch.trim() || undefined,
      page,
      pageSize,
    }),
    [filters.profileId, filters.skill, debouncedSearch, page, pageSize],
  );

  const urlState = useMemo<JobPoolUrlState>(
    () => ({
      filters: {
        ...filters,
        search: debouncedSearch.trim() || undefined,
      },
      page,
      pageSize,
    }),
    [filters, debouncedSearch, page, pageSize],
  );

  const replaceUrlState = useCallback(
    (next: JobPoolUrlState) => {
      const href = writeJobPoolStateToUrl(
        pathname,
        next,
        new URLSearchParams(searchParams.toString()),
      );
      router.replace(href, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    const fromUrl = readJobPoolStateFromUrl(searchParams);
    setFiltersState((current) => {
      const next: JobLinkFilters = {
        ...current,
        profileId: fromUrl.filters.profileId ?? "all",
        skill: fromUrl.filters.skill,
        search: fromUrl.filters.search,
        postedDatePreset: fromUrl.filters.postedDatePreset,
        postedOn: fromUrl.filters.postedOn,
        postedFrom: fromUrl.filters.postedFrom,
        postedTo: fromUrl.filters.postedTo,
        eligibility: fromUrl.filters.eligibility ?? current.eligibility,
        sortOrder: fromUrl.filters.sortOrder ?? current.sortOrder,
        workMode: fromUrl.filters.workMode,
        sourceType: fromUrl.filters.sourceType,
        status: fromUrl.filters.status,
        employmentType: fromUrl.filters.employmentType,
        linkSource: fromUrl.filters.linkSource,
      };

      if (JSON.stringify(current) === JSON.stringify(next)) {
        return current;
      }

      return next;
    });
  }, [searchParams]);

  useEffect(() => {
    if (jobPoolStateMatchesUrl(urlState, searchParams)) return;

    replaceUrlState(urlState);
  }, [urlState, searchParams, replaceUrlState]);

  const setFilters = useCallback(
    (next: JobLinkFilters | ((prev: JobLinkFilters) => JobLinkFilters)) => {
      setFiltersState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        if (shouldResetJobPoolPage(prev, resolved)) {
          replaceUrlState({
            filters: {
              ...resolved,
              search: resolved.search?.trim() || undefined,
            },
            page: 1,
            pageSize,
          });
        }
        return resolved;
      });
    },
    [pageSize, replaceUrlState],
  );

  const setPage = useCallback(
    (nextPage: number) => {
      replaceUrlState({
        filters: {
          ...filters,
          search: debouncedSearch.trim() || undefined,
        },
        page: Math.max(1, nextPage),
        pageSize,
      });
    },
    [replaceUrlState, filters, debouncedSearch, pageSize],
  );

  const setPageSize = useCallback(
    (nextPageSize: number) => {
      replaceUrlState({
        filters: {
          ...filters,
          search: debouncedSearch.trim() || undefined,
        },
        page: 1,
        pageSize: nextPageSize,
      });
    },
    [replaceUrlState, filters, debouncedSearch],
  );

  return {
    filters,
    setFilters,
    page,
    setPage,
    pageSize,
    setPageSize,
    apiFilters,
    poolUrlContext,
  };
};
